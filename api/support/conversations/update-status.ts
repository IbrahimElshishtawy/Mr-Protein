import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getAdminDb } from '../../_lib/firebaseAdmin.js';
import { verifyAppCheckHeader, verifySupportUser } from '../../_lib/supportAuth.js';

const schema = z.object({
  conversationId: z.string().trim().min(1).max(128),
  status: z.enum(['new', 'open', 'waiting', 'resolved', 'closed']),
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
  const ref = db.collection('supportConversations').doc(parsed.data.conversationId);
  const snap = await ref.get();
  if (!snap.exists) {
    return res.status(404).json({ error: 'المحادثة غير موجودة.' });
  }

  const updatedAt = new Date().toISOString();
  await ref.update({ status: parsed.data.status, updatedAt });
  return res.status(200).json({ ok: true, status: parsed.data.status, updatedAt });
}
