#!/usr/bin/env node
/**
 * Secure Admin Provisioning Script (run locally by project owner with Admin SDK env vars).
 * Usage:
 *   FIREBASE_PROJECT_ID=... FIREBASE_CLIENT_EMAIL=... FIREBASE_PRIVATE_KEY="..." \
 *   ADMIN_EMAIL=owner@example.com node scripts/provision-admin.mjs
 */
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
const adminEmail = process.env.ADMIN_EMAIL;

if (!projectId || !clientEmail || !privateKey || !adminEmail) {
  console.error('Missing required env vars: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, ADMIN_EMAIL');
  process.exit(1);
}

initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });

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
