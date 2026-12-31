import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdminDb } from '../../_lib/firebaseAdmin.js';
import { enforcePersistentRateLimit, verifyAppCheckHeader, verifySupportUser } from '../../_lib/supportAuth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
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

  const db = getAdminDb();

  if (!authUser.isAdmin) {
    const rate = await enforcePersistentRateLimit(db, `conv_list:uid:${authUser.uid}`, {
      maxCount: 60,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return res.status(429).json({ error: 'تم تجاوز الحد المسموح للاستعلام عن المحادثات.' });
    }
  }

  const limitParam = Math.min(50, Math.max(1, Number(req.query?.limit || 25)));
  const statusParam = typeof req.query?.status === 'string' ? req.query.status : 'all';
  const unreadOnly = req.query?.unreadOnly === 'true';

  try {
    let q = db.collection('supportConversations') as FirebaseFirestore.Query;
    if (!authUser.isAdmin) {
      q = q.where('visitorUid', '==', authUser.uid);
    } else if (unreadOnly) {
      q = q.where('unreadForAdmin', '>', 0);
    } else if (statusParam !== 'all') {
      q = q.where('status', '==', statusParam);
    }

    const snap = await q.orderBy('lastMessageAt', 'desc').limit(limitParam).get();
    const conversations = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    return res.status(200).json({ conversations });
  } catch (err) {
    console.error('list conversations error:', err);
    return res.status(500).json({ error: 'تعذر تحميل المحادثات.' });
  }
}
