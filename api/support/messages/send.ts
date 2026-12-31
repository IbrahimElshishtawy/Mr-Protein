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

const sendMessageSchema = z.object({
  conversationId: z.string().trim().min(1).max(128),
  text: z.string().trim().min(1).max(1000),
  clientMessageId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{4,64}$/, 'Invalid clientMessageId')
    .optional(),
  turnstileToken: z.string().trim().max(2048).optional(),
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
    return res.status(401).json({ error: 'غير مصرح.' });
  }

  const parsed = sendMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'نص الرسالة غير صالح أو يتجاوز 1000 حرف.' });
  }

  const db = getAdminDb();
  const clientIp = getClientIp(req);
  const { conversationId, text, clientMessageId, turnstileToken } = parsed.data;

  if (!authUser.isAdmin && (await isVisitorBlocked(db, authUser.uid))) {
    return res.status(403).json({ error: 'تم حظر هذا الزائر من إرسال الرسائل.' });
  }

  if (!authUser.isAdmin) {
    const rate = await enforcePersistentRateLimit(db, `msg_send:uid:${authUser.uid}`, {
      maxCount: 20,
      windowMs: 10 * 60 * 1000,
      cooldownMs: 1500,
    });

    if (!rate.allowed) {
      await logAbuseEvent(db, {
        uid: authUser.uid,
        ip: clientIp,
        reason: `message_${rate.reason}`,
        endpoint: '/api/support/messages/send',
      });
      return res.status(429).json({
        error:
          rate.reason === 'cooldown'
            ? 'يرجى الانتظار لحظة قبل إرسال رسالة أخرى.'
            : 'تم تجاوز الحد المسموح للرسائل. يرجى الانتظار قليلاً.',
      });
    }

    // Risk threshold: require Turnstile re-verification after 8 rapid messages in window
    if (rate.count >= 8) {
      if (!turnstileToken) {
        return res.status(428).json({
          error: 'يرجى إتمام التحقق البشري للمتابعة.',
          requiresTurnstile: true,
        });
      }
      const tv = await verifyTurnstileToken({
        db,
        token: turnstileToken,
        req,
        expectedAction: 'support_message',
      });
      if (!tv.ok) {
        return res.status(403).json({ error: tv.message, requiresTurnstile: true });
      }
    }
  }

  const convRef = db.collection('supportConversations').doc(conversationId);

  try {
    const result = await db.runTransaction(async (tx) => {
      const convSnap = await tx.get(convRef);
      if (!convSnap.exists) {
        return { errorStatus: 404, error: 'المحادثة غير موجودة.' };
      }

      const conv = convSnap.data()!;
      const isOwner = conv.visitorUid === authUser.uid;
      if (!authUser.isAdmin && !isOwner) {
        return { errorStatus: 403, error: 'غير مصرح لك بالوصول إلى هذه المحادثة.' };
      }

      if (!authUser.isAdmin && conv.status === 'closed') {
        return { errorStatus: 400, error: 'هذه المحادثة مغلقة حاليًا.' };
      }

      // Deduplicate by clientMessageId if provided
      const msgId = clientMessageId ? `c_${clientMessageId}` : undefined;
      const msgRef = msgId ? convRef.collection('messages').doc(msgId) : convRef.collection('messages').doc();

      if (msgId) {
        const existingMsg = await tx.get(msgRef);
        if (existingMsg.exists) {
          return { duplicate: true, message: existingMsg.data()! };
        }
      }

      const nowIso = new Date().toISOString();
      const senderRole = authUser.isAdmin ? 'admin' : 'guest';
      const messageData = {
        id: msgRef.id,
        ...(clientMessageId ? { clientMessageId } : {}),
        senderUid: authUser.uid,
        senderRole,
        text,
        messageType: 'text',
        createdAt: nowIso,
        readAt: null,
      };

      const nextStatus =
        senderRole === 'admin'
          ? conv.status === 'new'
            ? 'open'
            : conv.status
          : conv.status === 'resolved'
            ? 'open'
            : conv.status;

      tx.set(msgRef, messageData);
      tx.update(convRef, {
        status: nextStatus,
        updatedAt: nowIso,
        lastMessageAt: nowIso,
        lastMessagePreview: text.slice(0, 120),
        unreadForAdmin:
          senderRole === 'guest' ? Number(conv.unreadForAdmin || 0) + 1 : Number(conv.unreadForAdmin || 0),
        unreadForGuest:
          senderRole === 'admin' ? Number(conv.unreadForGuest || 0) + 1 : Number(conv.unreadForGuest || 0),
      });

      return { duplicate: false, message: messageData };
    });

    if ('errorStatus' in result && result.errorStatus) {
      return res.status(result.errorStatus).json({ error: result.error });
    }

    return res.status(result.duplicate ? 200 : 201).json({ message: result.message });
  } catch (err) {
    console.error('send support message error:', err);
    return res.status(500).json({ error: 'تعذر إرسال الرسالة.' });
  }
}
