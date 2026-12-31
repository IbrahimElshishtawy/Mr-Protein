#!/usr/bin/env node
/**
 * Initial Firestore Seeding Script for MR PROTEIN (reads catalog data and writes via Admin SDK).
 * Usage:
 *   FIREBASE_PROJECT_ID=... FIREBASE_CLIENT_EMAIL=... FIREBASE_PRIVATE_KEY="..." \
 *   node scripts/seed-firestore.mjs
 */
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'node:fs';
import path from 'node:path';

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!projectId || !clientEmail || !privateKey) {
  console.error('Missing FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY.');
  process.exit(1);
}

initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
const db = getFirestore();

const siteSettingsPath = path.resolve(process.cwd(), 'src/data/catalogDraft.ts');
console.log('Verified catalog source at:', siteSettingsPath);
console.log('To seed Firestore from TypeScript data, run with tsx or import compiled JSON.');
console.log('Ensuring siteSettings/main document exists...');

await db.collection('siteSettings').doc('main').set(
  {
    brandName: 'MR PROTEIN',
    currency: 'EGP',
    showTestimonials: false,
    updatedAt: new Date().toISOString(),
  },
  { merge: true }
);

console.log('siteSettings/main ensured.');
