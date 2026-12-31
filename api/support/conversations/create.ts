import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getAdminDb, getClientIp } from '../../_lib/firebaseAdmin.js';
import {
  enforcePersistentRateLimit,
  isVisitorBlocked,
  logAbuseEvent,
  verifyAppCheckHeader,
  verifySupportUser,
  verifyTurnstileToken,
} from '../../_lib/supportAuth.js';

const createConvSchema = z.object({
  turnstileToken: z.string().trim().min(1).max(2048),
  category: z.enum([
    'product_inquiry',
    'product_availability',
    'order_followup',
    'delivery_inquiry',
    'complaint',
    'other',
  ]),
  guestDisplayName: z.string().trim().max(80).optional().or(z.literal('')),
  guestPhone: z
    .string()
    .trim()
    .regex(/^[0-9+\s()-]{7,25}$/, 'Invalid phone format')
    .optional()
    .or(z.literal('')),
  productId: z.string().trim().max(120).optional().or(z.literal('')),
  orderReference: z.string().trim().max(50).optional().or(z.literal('')),
  initialMessage: z.string().trim().min(1).max(1000),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const appCheckOk = await verifyAppCheckHeader(req);
  if (!appCheckOk) {
    return res.status(403).json({ error: 'فشل التحقق من التطبيق (App Check).' });
  }

  const authUser = await verifySupportUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'يرجى تهيئة جلسة الدعم أولاً.' });
  }

  const parsed = createConvSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'بيانات المحادثة غير صالحة.' });
  }

  const db = getAdminDb();
  const clientIp = getClientIp(req);

  if (await isVisitorBlocked(db, authUser.uid)) {
    return res.status(403).json({ error: 'تم حظر هذا الزائر من استخدام خدمة الدردشة.' });
  }

  const visitorRate = await enforcePersistentRateLimit(db, `conv_create:uid:${authUser.uid}`, {
    maxCount: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!visitorRate.allowed) {
    await logAbuseEvent(db, {
      uid: authUser.uid,
      ip: clientIp,
      reason: 'conversation_create_rate_limit',
      endpoint: '/api/support/conversations/create',
    });
    return res.status(429).json({ error: 'تم تجاوز الحد المسموح لبدء محادثات جديدة.' });
  }

  if (clientIp !== 'unknown') {
    const ipRate = await enforcePersistentRateLimit(db, `conv_create:ip:${clientIp}`, {
      maxCount: 15,
      windowMs: 60 * 60 * 1000,
    });
    if (!ipRate.allowed) {
      return res.status(429).json({ error: 'تم تجاوز الحد المسموح من هذا الاتصال.' });
    }
  }

  const turnstileResult = await verifyTurnstileToken({
    db,
    token: parsed.data.turnstileToken,
    req,
    expectedAction: 'support_start',
  });
  if (!turnstileResult.ok) {
    await logAbuseEvent(db, {
      uid: authUser.uid,
      ip: clientIp,
      reason: `turnstile_${turnstileResult.code}`,
      endpoint: '/api/support/conversations/create',
    });
    return res.status(403).json({ error: turnstileResult.message });
  }

  const nowIso = new Date().toISOString();
  const { category, guestDisplayName, guestPhone, productId, orderReference, initialMessage } =
    parsed.data;

  const convRef = db.collection('supportConversations').doc();
  const msgRef = convRef.collection('messages').doc();

  const conversationData = {
    id: convRef.id,
    visitorUid: authUser.uid,
    guestDisplayName: guestDisplayName || 'زائر',
    ...(guestPhone ? { guestPhone } : {}),
    category,
    ...(productId ? { productId } : {}),
    ...(orderReference ? { orderReference } : {}),
    status: 'new',
    assignedAdminUid: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    lastMessageAt: nowIso,
    lastMessagePreview: initialMessage.slice(0, 120),
    unreadForAdmin: 1,
    unreadForGuest: 0,
    humanVerifiedAt: nowIso,
  };

  const firstMessageData = {
    id: msgRef.id,
    senderUid: authUser.uid,
    senderRole: 'guest',
    text: initialMessage,
    messageType: 'text',
    createdAt: nowIso,
    readAt: null,
  };

  await db.runTransaction(async (tx) => {
    tx.set(convRef, conversationData);
    tx.set(msgRef, firstMessageData);
  });

  return res.status(201).json({ conversation: conversationData });
}
