import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import {
  checkRateLimit,
  getAdminDb,
  normalizePhoneServer,
} from '../_lib/firebaseAdmin';

const trackSchema = z.object({
  orderRef: z.string().trim().toUpperCase().regex(/^MRP-\d{8}-\d{4}$/),
  phone: z.string().trim().min(8).max(20),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const clientIp =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
  if (!checkRateLimit(`track:${clientIp}`, 15, 60_000)) {
    return res.status(429).json({ error: 'محاولات كثيرة. يرجى الانتظار دقيقة.' });
  }

  const parsed = trackSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'يرجى التحقق من صيغة رقم الطلب ورقم الهاتف.' });
  }

  try {
    const db = getAdminDb();
    const { orderRef, phone } = parsed.data;
    const normalized = normalizePhoneServer(phone);

    const snap = await db
      .collection('orders')
      .where('orderRef', '==', orderRef)
      .limit(1)
      .get();

    if (snap.empty) {
      return res.status(404).json({ error: 'لم يتم العثور على طلب مطابق لهذه البيانات.' });
    }

    const data = snap.docs[0].data();
    const storedPhone = normalizePhoneServer(String(data.customer?.phone || ''));
    const storedWa = normalizePhoneServer(String(data.customer?.whatsappPhone || ''));

    if (normalized !== storedPhone && normalized !== storedWa) {
      return res.status(404).json({ error: 'لم يتم العثور على طلب مطابق لهذه البيانات.' });
    }

    // Return safe public tracking view without exposing full private address or admin notes
    return res.status(200).json({
      order: {
        orderRef: data.orderRef,
        status: data.status,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
        currency: data.currency,
        subtotal: data.subtotal,
        deliveryCost: data.deliveryCost,
        total: data.total,
        hasUnpricedItems: data.hasUnpricedItems,
        publicNote: data.publicNote || '',
        items: data.items,
        city: data.customer?.city || '',
        governorate: data.customer?.governorate || '',
      },
    });
  } catch (err) {
    console.error('track order error:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء التحقق من الطلب.' });
  }
}
