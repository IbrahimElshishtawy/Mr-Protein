import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getAdminDb } from '../../_lib/firebaseAdmin.js';
import { verifyAppCheckHeader, verifySupportUser } from '../../_lib/supportAuth.js';

const schema = z.object({
  conversationId: z.string().trim().min(1).max(128),
  blocked: z.boolean(),
  reason: z.string().trim().max(300).optional(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  if (!(await verifyAppCheckHeader(req))) {
    return res.status(403).json({ error: 'App Check failed.' });
  }
  const authUser = await verifySupportUser(req);
  if (!authUser || !authUser.isAdmin) {
    return res.status(403).json({ error: 'غير مصرح.' });
  }

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'بيانات غير صالحة.' });
  }

  const db = getAdminDb();
  const convRef = db.collection('supportConversations').doc(parsed.data.conversationId);
  const convSnap = await convRef.get();
  if (!convSnap.exists) {
    return res.status(404).json({ error: 'المحادثة غير موجودة.' });
  }

  const visitorUid = convSnap.data()!.visitorUid as string;
  const nowIso = new Date().toISOString();

  await db.runTransaction(async (tx) => {
    const blockRef = db.collection('chatBlockedVisitors').doc(visitorUid);
    if (parsed.data.blocked) {
      tx.set(blockRef, {
        uid: visitorUid,
        blocked: true,
        reason: parsed.data.reason || 'Blocked by admin',
        blockedBy: authUser.uid,
        updatedAt: nowIso,
      });
      tx.update(convRef, { status: 'closed', updatedAt: nowIso });
    } else {
      tx.set(blockRef, {
        uid: visitorUid,
        blocked: false,
        updatedAt: nowIso,
      });
    }
  });

  return res.status(200).json({ ok: true, blocked: parsed.data.blocked, visitorUid });
}
