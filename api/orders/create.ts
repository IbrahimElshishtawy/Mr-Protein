import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import {
  checkRateLimit,
  generateOrderRef,
  getAdminDb,
  normalizePhoneServer,
} from '../_lib/firebaseAdmin';

const createOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  customer: z.object({
    customerName: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(8).max(20),
    whatsappPhone: z.string().trim().max(20).optional().or(z.literal('')),
    governorate: z.string().trim().min(2).max(60),
    city: z.string().trim().min(2).max(80),
    fullAddress: z.string().trim().min(8).max(300),
    deliveryNotes: z.string().trim().max(300).optional().or(z.literal('')),
    orderNotes: z.string().trim().max(300).optional().or(z.literal('')),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1).max(100),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1)
    .max(30),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const clientIp =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
  if (!checkRateLimit(`create:${clientIp}`, 10, 60_000)) {
    return res.status(429).json({ error: 'تم تجاوز الحد المسموح من الطلبات. يرجى الانتظار قليلاً.' });
  }

  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'بيانات الطلب غير مكتملة أو غير صالحة.' });
  }

  try {
    const db = getAdminDb();
    const { idempotencyKey, customer, items } = parsed.data;

    // Duplicate submission protection
    const existingSnap = await db
      .collection('orders')
      .where('idempotencyKey', '==', idempotencyKey)
      .limit(1)
      .get();

    if (!existingSnap.empty) {
      const existing = existingSnap.docs[0];
      return res.status(200).json({ order: { id: existing.id, ...existing.data() } });
    }

    // Fetch site settings for currency and delivery fee
    const settingsSnap = await db.collection('siteSettings').doc('main').get();
    const settingsData = settingsSnap.exists ? settingsSnap.data() : {};
    const currency = (settingsData?.currency as string) || 'EGP';
    const deliveryCost =
      typeof settingsData?.deliveryFee === 'number' ? settingsData.deliveryFee : null;

    // Recalculate prices and availability strictly on the server
    const snapshots = [];
    let hasUnpricedItems = false;
    let subtotalAcc = 0;

    for (const reqItem of items) {
      const prodDoc = await db.collection('products').doc(reqItem.productId).get();
      if (!prodDoc.exists) {
        return res.status(400).json({ error: `المنتج غير موجود: ${reqItem.productId}` });
      }
      const prod = prodDoc.data()!;
      if (prod.published !== true) {
        return res.status(400).json({ error: `المنتج غير متاح حاليًا: ${reqItem.productId}` });
      }
      if (prod.availability === 'out_of_stock') {
        return res.status(400).json({
          error: `المنتج نفد من المخزون: ${prod.name?.ar || reqItem.productId}`,
        });
      }

      const unitPrice = typeof prod.price === 'number' ? prod.price : null;
      if (unitPrice === null) {
        hasUnpricedItems = true;
      } else {
        subtotalAcc += unitPrice * reqItem.quantity;
      }

      snapshots.push({
        productId: prodDoc.id,
        slug: prod.slug,
        sku: prod.sku,
        name: prod.name,
        packagingBrand: prod.packagingBrand,
        sizeText: prod.sizeText || '',
        quantity: reqItem.quantity,
        unitPrice,
        lineTotal: unitPrice !== null ? unitPrice * reqItem.quantity : null,
      });
    }

    const subtotal = hasUnpricedItems ? null : subtotalAcc;
    const total = subtotal !== null ? subtotal + (deliveryCost ?? 0) : null;
    const nowIso = new Date().toISOString();
    const orderRef = generateOrderRef();
    const normalizedPhone = normalizePhoneServer(customer.phone);

    const orderDocRef = db.collection('orders').doc();
    const orderData = {
      id: orderDocRef.id,
      orderRef,
      idempotencyKey,
      customer: {
        ...customer,
        phone: normalizedPhone,
        whatsappPhone: customer.whatsappPhone
          ? normalizePhoneServer(customer.whatsappPhone)
          : normalizedPhone,
      },
      productIds: snapshots.map((s) => s.productId),
      items: snapshots,
      subtotal,
      deliveryCost,
      total,
      hasUnpricedItems,
      currency,
      status: 'pending',
      adminNotes: '',
      publicNote: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const batch = db.batch();
    batch.set(orderDocRef, orderData);

    const historyRef = db.collection('orderStatusHistory').doc();
    batch.set(historyRef, {
      id: historyRef.id,
      orderId: orderDocRef.id,
      orderRef,
      fromStatus: null,
      toStatus: 'pending',
      note: 'Order created via website checkout',
      changedBy: 'system',
      changedAt: nowIso,
    });

    const customerDocId = normalizedPhone.replace(/[^\d]/g, '');
    if (customerDocId) {
      const custRef = db.collection('customers').doc(customerDocId);
      const custSnap = await custRef.get();
      const prevCount = custSnap.exists ? Number(custSnap.data()?.ordersCount || 0) : 0;
      batch.set(
        custRef,
        {
          id: customerDocId,
          name: customer.customerName,
          phone: normalizedPhone,
          governorate: customer.governorate,
          city: customer.city,
          ordersCount: prevCount + 1,
          lastOrderRef: orderRef,
          lastOrderAt: nowIso,
        },
        { merge: true }
      );
    }

    await batch.commit();
    return res.status(201).json({ order: orderData });
  } catch (err) {
    console.error('create order error:', err);
    return res.status(500).json({ error: 'تعذر تسجيل الطلب على الخادم.' });
  }
}
