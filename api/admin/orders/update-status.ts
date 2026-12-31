import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getAdminDb, verifyAdminRequest } from '../../_lib/firebaseAdmin';

const updateStatusSchema = z.object({
  orderId: z.string().trim().min(1),
  status: z.enum([
    'pending',
    'contacted',
    'confirmed',
    'preparing',
    'ready',
    'completed',
    'cancelled',
  ]),
  adminNotes: z.string().max(1000).optional(),
  publicNote: z.string().max(500).optional(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const adminToken = await verifyAdminRequest(req);
  if (!adminToken) {
    return res.status(403).json({ error: 'غير مصرح لك بتنفيذ هذا الإجراء.' });
  }

  const parsed = updateStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'بيانات تحديث الحالة غير صالحة.' });
  }

  try {
    const db = getAdminDb();
    const { orderId, status, adminNotes, publicNote } = parsed.data;
    const orderRef = db.collection('orders').doc(orderId);
    const snap = await orderRef.get();

    if (!snap.exists) {
      return res.status(404).json({ error: 'الطلب غير موجود.' });
    }

    const prevData = snap.data()!;
    const nowIso = new Date().toISOString();

    const updatedPayload = {
      status,
      ...(adminNotes !== undefined ? { adminNotes } : {}),
      ...(publicNote !== undefined ? { publicNote } : {}),
      updatedAt: nowIso,
    };

    const batch = db.batch();
    batch.update(orderRef, updatedPayload);

    const historyRef = db.collection('orderStatusHistory').doc();
    batch.set(historyRef, {
      id: historyRef.id,
      orderId,
      orderRef: prevData.orderRef,
      fromStatus: prevData.status,
      toStatus: status,
      note: adminNotes || `Status updated to ${status}`,
      changedBy: adminToken.email || adminToken.uid,
      changedAt: nowIso,
    });

    await batch.commit();

    return res.status(200).json({
      order: {
        ...prevData,
        ...updatedPayload,
      },
    });
  } catch (err) {
    console.error('update status error:', err);
    return res.status(500).json({ error: 'تعذر تحديث حالة الطلب.' });
  }
}
