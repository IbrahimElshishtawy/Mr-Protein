import crypto from 'node:crypto';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { VercelRequest } from '@vercel/node';

let adminApp: App | null = null;
let testDbOverride: Firestore | null = null;
let testAuthVerifierOverride: ((token: string) => Promise<DecodedIdToken | null>) | null = null;

export function setAdminDbForTests(db: Firestore | null) {
  testDbOverride = db;
}

export function setAdminAuthVerifierForTests(
  fn: ((token: string) => Promise<DecodedIdToken | null>) | null
) {
  testAuthVerifierOverride = fn;
}

export function getAdminApp(): App {
  if (adminApp) return adminApp;
  if (getApps().length > 0) {
    adminApp = getApps()[0];
    return adminApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase Admin SDK environment variables are not configured.');
  }

  adminApp = initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
  return adminApp;
}

export function getAdminDb(): Firestore {
  if (testDbOverride) return testDbOverride;
  return getFirestore(getAdminApp());
}

export async function verifyAdminRequest(req: VercelRequest): Promise<DecodedIdToken | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const decoded = testAuthVerifierOverride
      ? await testAuthVerifierOverride(token)
      : await getAuth(getAdminApp()).verifyIdToken(token, true);
    if (decoded && (decoded.admin === true || decoded.role === 'admin')) {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizePhoneServer(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  if (digits.startsWith('01') && digits.length === 11) return `+2${digits}`;
  return digits;
}

export function hasMinimumDigits(raw: string, minDigits = 8): boolean {
  return raw.replace(/\D/g, '').length >= minDigits;
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = new Uint8Array(Buffer.from(a, 'utf8'));
  const bufB = new Uint8Array(Buffer.from(b, 'utf8'));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashIdempotencyKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

export function generateOrderRef(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = String(crypto.randomInt(1000, 10000));
  return `MRP-${y}${m}${d}-${rand}`;
}

export function getClientIp(req: VercelRequest): string {
  // Prefer Vercel's trusted edge header so spoofed client headers cannot bypass IP rate limits
  const vercelIp = req.headers['x-vercel-forwarded-for'];
  if (typeof vercelIp === 'string' && vercelIp.trim()) {
    return vercelIp.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 12, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

export function resetRateLimitForTests() {
  rateBuckets.clear();
}
