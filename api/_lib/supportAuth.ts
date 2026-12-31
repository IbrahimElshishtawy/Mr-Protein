import crypto from 'node:crypto';
import type { VercelRequest } from '@vercel/node';
import { getAppCheck } from 'firebase-admin/app-check';
import { getAuth } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';
import { getAdminApp, getClientIp } from './firebaseAdmin.js';

export interface SupportAuthContext {
  uid: string;
  isAdmin: boolean;
  isAnonymous: boolean;
  email?: string;
}

export interface TurnstileVerifyResult {
  success: boolean;
  action?: string;
  hostname?: string;
  challenge_ts?: string;
  'error-codes'?: string[];
}

type SupportAuthVerifier = (token: string) => Promise<SupportAuthContext | null>;
type AppCheckVerifier = (token: string) => Promise<boolean>;
type TurnstileFetchFn = (token: string, remoteIp: string) => Promise<TurnstileVerifyResult>;

let testSupportAuthVerifier: SupportAuthVerifier | null = null;
let testAppCheckVerifier: AppCheckVerifier | null = null;
let testTurnstileVerifier: TurnstileFetchFn | null = null;

export function setSupportAuthVerifierForTests(fn: SupportAuthVerifier | null) {
  testSupportAuthVerifier = fn;
}

export function setAppCheckVerifierForTests(fn: AppCheckVerifier | null) {
  testAppCheckVerifier = fn;
}

export function setTurnstileVerifierForTests(fn: TurnstileFetchFn | null) {
  testTurnstileVerifier = fn;
}

export async function verifySupportUser(req: VercelRequest): Promise<SupportAuthContext | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    if (testSupportAuthVerifier) {
      return await testSupportAuthVerifier(token);
    }
    const decoded = await getAuth(getAdminApp()).verifyIdToken(token, true);
    const isAdmin = decoded.admin === true || decoded.role === 'admin';
    const signInProvider = decoded.firebase?.sign_in_provider;
    return {
      uid: decoded.uid,
      isAdmin,
      isAnonymous: signInProvider === 'anonymous',
      email: decoded.email,
    };
  } catch {
    return null;
  }
}

export async function verifyAppCheckHeader(req: VercelRequest): Promise<boolean> {
  const raw = req.headers['x-firebase-appcheck'];
  const token = typeof raw === 'string' ? raw.trim() : Array.isArray(raw) ? raw[0]?.trim() : '';
  if (!token) return false;

  try {
    if (testAppCheckVerifier) {
      return await testAppCheckVerifier(token);
    }
    await getAppCheck(getAdminApp()).verifyToken(token, { consume: true });
    return true;
  } catch {
    return false;
  }
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export async function verifyTurnstileToken(params: {
  db: Firestore;
  token: string;
  req: VercelRequest;
  expectedAction: string;
}): Promise<{ ok: true } | { ok: false; code: 'invalid' | 'expired' | 'reused'; message: string }> {
  const { db, token, req, expectedAction } = params;

  if (!token || token.length > 2048) {
    return { ok: false, code: 'invalid', message: 'رمز التحقق البشري غير صالح.' };
  }

  const tokenHash = sha256Hex(token);
  const usedRef = db.collection('chatTurnstileUsed').doc(tokenHash);

  const clientIp = getClientIp(req);
  let result: TurnstileVerifyResult;

  try {
    if (testTurnstileVerifier) {
      result = await testTurnstileVerifier(token, clientIp);
    } else {
      const secret = process.env.TURNSTILE_SECRET_KEY;
      if (!secret) {
        return { ok: false, code: 'invalid', message: 'خدمة التحقق غير مهيأة على الخادم.' };
      }
      const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: AbortSignal.timeout(10_000),
        body: new URLSearchParams({
          secret,
          response: token,
          ...(clientIp !== 'unknown' ? { remoteip: clientIp } : {}),
        }),
      });
      if (!r.ok) {
        return { ok: false, code: 'invalid', message: 'تعذر التحقق من رمز الأمان.' };
      }
      result = (await r.json()) as TurnstileVerifyResult;
    }
  } catch {
    return { ok: false, code: 'invalid', message: 'فشل الاتصال بخدمة التحقق.' };
  }

  if (!result.success) {
    const codes = result['error-codes'] || [];
    if (codes.includes('timeout-or-duplicate')) {
      return { ok: false, code: 'expired', message: 'انتهت صلاحية التحقق أو تم استخدامه مسبقًا.' };
    }
    return { ok: false, code: 'invalid', message: 'فشل التحقق البشري.' };
  }

  if (result.action !== expectedAction) {
    return { ok: false, code: 'invalid', message: 'عدم تطابق إجراء التحقق.' };
  }

  const allowedHostnames = (process.env.TURNSTILE_HOSTNAMES || '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean);
  if (process.env.VERCEL_ENV === 'production' && allowedHostnames.length === 0) {
    return { ok: false, code: 'invalid', message: 'إعدادات نطاق التحقق غير مكتملة.' };
  }
  if (allowedHostnames.length > 0 && (!result.hostname || !allowedHostnames.includes(result.hostname))) {
    return { ok: false, code: 'invalid', message: 'نطاق التحقق غير مصرح به.' };
  }

  // Enforce 5-minute Turnstile token lifetime
  if (result.challenge_ts) {
    const issuedAt = Date.parse(result.challenge_ts);
    if (!Number.isNaN(issuedAt) && Date.now() - issuedAt > 5 * 60 * 1000) {
      return { ok: false, code: 'expired', message: 'انتهت صلاحية رمز التحقق (أكثر من 5 دقائق).' };
    }
  }

  // Atomic replay protection: reject reused tokens
  const recorded = await db.runTransaction(async (tx) => {
    const snap = await tx.get(usedRef);
    if (snap.exists) return false;
    tx.set(usedRef, {
      usedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    return true;
  });

  if (!recorded) {
    return { ok: false, code: 'reused', message: 'تم استخدام رمز التحقق هذا من قبل.' };
  }

  return { ok: true };
}

export async function isVisitorBlocked(db: Firestore, visitorUid: string): Promise<boolean> {
  const snap = await db.collection('chatBlockedVisitors').doc(visitorUid).get();
  return snap.exists && snap.data()?.blocked === true;
}

export async function logAbuseEvent(
  db: Firestore,
  payload: { uid: string; ip: string; reason: string; endpoint: string }
) {
  try {
    await db.collection('chatAbuseLogs').doc().set({
      ...payload,
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Non-fatal logging
  }
}

export async function enforcePersistentRateLimit(
  db: Firestore,
  bucketKey: string,
  opts: { maxCount: number; windowMs: number; cooldownMs?: number }
): Promise<{ allowed: true; count: number } | { allowed: false; reason: 'cooldown' | 'limit'; count: number }> {
  const ref = db.collection('chatRateLimits').doc(sha256Hex(bucketKey));
  const now = Date.now();

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data()! : null;

    if (!data || now > Number(data.resetAt || 0)) {
      tx.set(ref, {
        count: 1,
        resetAt: now + opts.windowMs,
        lastRequestAt: now,
      });
      return { allowed: true as const, count: 1 };
    }

    const lastRequestAt = Number(data.lastRequestAt || 0);
    if (opts.cooldownMs && now - lastRequestAt < opts.cooldownMs) {
      return { allowed: false as const, reason: 'cooldown' as const, count: Number(data.count || 0) };
    }

    const nextCount = Number(data.count || 0) + 1;
    if (nextCount > opts.maxCount) {
      return { allowed: false as const, reason: 'limit' as const, count: nextCount };
    }

    tx.update(ref, {
      count: nextCount,
      lastRequestAt: now,
    });
    return { allowed: true as const, count: nextCount };
  });
}
