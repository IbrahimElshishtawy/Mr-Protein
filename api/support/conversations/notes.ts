import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getAdminDb } from '../../_lib/firebaseAdmin.js';
import { verifyAppCheckHeader, verifySupportUser } from '../../_lib/supportAuth.js';

const schema = z.object({
  conversationId: z.string().trim().min(1).max(128),
  text: z.string().trim().min(1).max(1000),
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
    return res.status(400).json({ error: 'نص الملاحظة غير صالح.' });
  }

  const db = getAdminDb();
  const convRef = db.collection('supportConversations').doc(parsed.data.conversationId);
  const convSnap = await convRef.get();
  if (!convSnap.exists) {
    return res.status(404).json({ error: 'المحادثة غير موجودة.' });
  }

  const noteRef = convRef.collection('internalNotes').doc();
  const note = {
    id: noteRef.id,
    authorUid: authUser.uid,
    authorEmail: authUser.email || '',
    text: parsed.data.text,
    createdAt: new Date().toISOString(),
  };

  await noteRef.set(note);
  return res.status(201).json({ note });
}
