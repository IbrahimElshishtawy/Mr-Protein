import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getAdminDb } from '../_lib/firebaseAdmin.js';
import { verifyAppCheckHeader, verifySupportUser } from '../_lib/supportAuth.js';

const schema = z.object({
  isOnline: z.boolean(),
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
  const nowIso = new Date().toISOString();
  const agentRef = db.collection('supportAgents').doc(authUser.uid);
  const settingsRef = db.collection('supportSettings').doc('main');

  const onlineAdminCount = await db.runTransaction(async (tx) => {
    const agentSnap = await tx.get(agentRef);
    const prevOnline = agentSnap.exists ? Boolean(agentSnap.data()?.isOnline) : false;
    const settingsSnap = await tx.get(settingsRef);
    const prevCount = settingsSnap.exists ? Number(settingsSnap.data()?.onlineAdminCount || 0) : 0;

    let nextCount = prevCount;
    if (parsed.data.isOnline && !prevOnline) nextCount += 1;
    if (!parsed.data.isOnline && prevOnline) nextCount = Math.max(0, prevCount - 1);

    tx.set(
      agentRef,
      {
        uid: authUser.uid,
        email: authUser.email || '',
        isOnline: parsed.data.isOnline,
        ...(parsed.data.isOnline ? { lastHeartbeatAt: nowIso } : {}),
        updatedAt: nowIso,
      },
      { merge: true }
    );

    tx.set(
      settingsRef,
      {
        onlineAdminCount: nextCount,
        ...(parsed.data.isOnline ? { lastOnlineHeartbeatAt: nowIso } : {}),
        updatedAt: nowIso,
      },
      { merge: true }
    );

    return nextCount;
  });

  return res.status(200).json({
    ok: true,
    isOnline: parsed.data.isOnline,
    onlineAdminCount,
    ...(parsed.data.isOnline ? { lastOnlineHeartbeatAt: nowIso } : {}),
  });
}
