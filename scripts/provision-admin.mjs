#!/usr/bin/env node
/**
 * Secure Admin Provisioning Script (run locally by project owner).
 *
 * Option A (Recommended — avoids shell newline escaping issues):
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json \
 *   ADMIN_EMAIL=prosetup203@gmail.com node scripts/provision-admin.mjs
 *
 * Option B (Env vars):
 *   FIREBASE_PROJECT_ID=... FIREBASE_CLIENT_EMAIL=... FIREBASE_PRIVATE_KEY="..." \
 *   ADMIN_EMAIL=prosetup203@gmail.com node scripts/provision-admin.mjs
 */
import fs from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const adminEmail = process.env.ADMIN_EMAIL;
if (!adminEmail) {
  console.error('Missing required env var: ADMIN_EMAIL');
  process.exit(1);
}

const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
let serviceAccount;

if (credPath) {
  if (!fs.existsSync(credPath)) {
    console.error(`Service account file not found: ${credPath}`);
    process.exit(1);
  }
  serviceAccount = JSON.parse(fs.readFileSync(credPath, 'utf8'));
} else {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    console.error(
      'Set GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json OR FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.'
    );
    process.exit(1);
  }
  serviceAccount = { projectId, clientEmail, privateKey };
}

initializeApp({ credential: cert(serviceAccount) });

const auth = getAuth();
const db = getFirestore();

const user = await auth.getUserByEmail(adminEmail);
await auth.setCustomUserClaims(user.uid, { admin: true, role: 'admin' });
await db.collection('adminUsers').doc(user.uid).set(
  {
    uid: user.uid,
    email: user.email,
    role: 'admin',
    provisionedAt: new Date().toISOString(),
  },
  { merge: true }
);

console.log(`Provisioned admin custom claims for ${adminEmail} (uid: ${user.uid})`);
