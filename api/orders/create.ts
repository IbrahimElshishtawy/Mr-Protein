import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import {
  checkRateLimit,
  generateOrderRef,
  getAdminDb,
  getClientIp,
  hashIdempotencyKey,
  hasMinimumDigits,
  normalizePhoneServer,
} from '../_lib/firebaseAdmin.js';

const createOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  customer: z.object({
    customerName: z.string().trim().min(2).max(80),
    phone: z
      .string()
      .trim()
      .min(8)
      .max(20)
      .refine((v) => hasMinimumDigits(v, 8), 'Invalid phone digits'),
    whatsappPhone: z
      .string()
      .trim()
      .max(20)
      .optional()
      .or(z.literal(''))
      .refine((v) => !v || hasMinimumDigits(v, 8), 'Invalid WhatsApp digits'),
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

class OrderValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const clientIp = getClientIp(req);
  if (!checkRateLimit(`create:${clientIp}`, 10, 60_000)) {
    return res.status(429).json({ error: 'تم تجاوز الحد المسموح من الطلبات. يرجى الانتظار قليلاً.' });
  }

  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'بيانات الطلب غير مكتملة أو غير صالحة.' });
  }

  const { idempotencyKey, customer, items } = parsed.data;

  // Merge duplicate productIds and enforce max quantity per product (20)
  const mergedMap = new Map<string, number>();
  for (const item of items) {
    const nextQty = (mergedMap.get(item.productId) ?? 0) + item.quantity;
    if (nextQty > 20 || nextQty < 1) {
      return res.status(400).json({ error: 'الكمية المطلوبة للمنتج تتجاوز الحد المسموح (20).' });
    }
    mergedMap.set(item.productId, nextQty);
  }
  const normalizedItems = Array.from(mergedMap.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));

  try {
    const db = getAdminDb();
    const keyHash = hashIdempotencyKey(idempotencyKey);
    const idempRef = db.collection('orderIdempotency').doc(keyHash);

    const txResult = await db.runTransaction(async (tx) => {
      const idempSnap = await tx.get(idempRef);
      if (idempSnap.exists) {
        const existingOrderId = idempSnap.data()?.orderId as string | undefined;
        if (existingOrderId) {
          const existingOrderSnap = await tx.get(db.collection('orders').doc(existingOrderId));
          if (existingOrderSnap.exists) {
            return { isDuplicate: true, order: existingOrderSnap.data()! };
          }
        }
      }

      const settingsSnap = await tx.get(db.collection('siteSettings').doc('main'));
      const settingsData = settingsSnap.exists ? settingsSnap.data() : {};
      const currency = (settingsData?.currency as string) || 'EGP';
      const deliveryCost =
        typeof settingsData?.deliveryFee === 'number' ? settingsData.deliveryFee : null;

      const productSnaps = await Promise.all(
        normalizedItems.map((item) => tx.get(db.collection('products').doc(item.productId)))
      );

      const snapshots = [];
      let hasUnpricedItems = false;
      let subtotalAcc = 0;

      for (let i = 0; i < normalizedItems.length; i += 1) {
        const reqItem = normalizedItems[i];
        const prodDoc = productSnaps[i];
        if (!prodDoc.exists) {
          throw new OrderValidationError(`المنتج غير موجود: ${reqItem.productId}`, 400);
        }
        const prod = prodDoc.data()!;
        if (prod.published !== true) {
          throw new OrderValidationError(`المنتج غير متاح حاليًا: ${reqItem.productId}`, 400);
        }
        if (prod.availability === 'out_of_stock') {
          throw new OrderValidationError(
            `المنتج نفد من المخزون: ${prod.name?.ar || reqItem.productId}`,
            400
          );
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
      const normalizedWa = customer.whatsappPhone
        ? normalizePhoneServer(customer.whatsappPhone)
        : normalizedPhone;

      const customerDocId = normalizedPhone.replace(/[^\d]/g, '');
      let prevCustomerOrdersCount = 0;
      const custRef = customerDocId ? db.collection('customers').doc(customerDocId) : null;
      if (custRef) {
        const custSnap = await tx.get(custRef);
        prevCustomerOrdersCount = custSnap.exists ? Number(custSnap.data()?.ordersCount || 0) : 0;
      }

      const orderDocRef = db.collection('orders').doc();
      const orderData = {
        id: orderDocRef.id,
        orderRef,
        idempotencyKey: keyHash,
        customer: {
          ...customer,
          phone: normalizedPhone,
          whatsappPhone: normalizedWa,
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

      tx.set(orderDocRef, orderData);
      tx.set(idempRef, {
        orderId: orderDocRef.id,
        orderRef,
        createdAt: nowIso,
      });

      const historyRef = db.collection('orderStatusHistory').doc();
      tx.set(historyRef, {
        id: historyRef.id,
        orderId: orderDocRef.id,
        orderRef,
        fromStatus: null,
        toStatus: 'pending',
        note: 'Order created via website checkout',
        changedBy: 'system',
        changedAt: nowIso,
      });

      if (custRef) {
        tx.set(
          custRef,
          {
            id: customerDocId,
            name: customer.customerName,
            phone: normalizedPhone,
            governorate: customer.governorate,
            city: customer.city,
            ordersCount: prevCustomerOrdersCount + 1,
            lastOrderRef: orderRef,
            lastOrderAt: nowIso,
            updatedAt: nowIso,
          },
          { merge: true }
        );
      }

      return { isDuplicate: false, order: orderData };
    });

    const { adminNotes: _adminNotes, idempotencyKey: _ik, ...safeOrder } = txResult.order as Record<
      string,
      unknown
    >;

    return res.status(txResult.isDuplicate ? 200 : 201).json({ order: safeOrder });
  } catch (err) {
    if (err instanceof OrderValidationError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('create order error:', err);
    return res.status(500).json({ error: 'تعذر تسجيل الطلب على الخادم.' });
  }
}
