import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getAdminDb } from '../../_lib/firebaseAdmin.js';
import { verifyAppCheckHeader, verifySupportUser } from '../../_lib/supportAuth.js';

const markReadSchema = z.object({
  conversationId: z.string().trim().min(1).max(128),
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

  const parsed = markReadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'معرف المحادثة غير صالح.' });
  }

  const db = getAdminDb();
  const convRef = db.collection('supportConversations').doc(parsed.data.conversationId);

  try {
    const convSnap = await convRef.get();
    if (!convSnap.exists) {
      return res.status(404).json({ error: 'المحادثة غير موجودة.' });
    }
    const conv = convSnap.data()!;
    if (!authUser.isAdmin && conv.visitorUid !== authUser.uid) {
      return res.status(403).json({ error: 'غير مصرح لك بتعديل هذه المحادثة.' });
    }

    const nowIso = new Date().toISOString();
    await convRef.update(
      authUser.isAdmin
        ? { unreadForAdmin: 0, updatedAt: nowIso }
        : { unreadForGuest: 0, updatedAt: nowIso }
    );

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('mark-read error:', err);
    return res.status(500).json({ error: 'تعذر تحديث حالة القراءة.' });
  }
}
