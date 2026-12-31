# MR PROTEIN — Phase 3: Live Support Security Fixes

> **Audit Date:** 2026-12-31  
> **Scope:** Independent security review & hardening of Live Support (`api/_lib/supportAuth.ts`, `api/_lib/firebaseAdmin.ts`, `api/support/**`, `src/pages/admin/AdminSupportPage.tsx`, `src/components/support/LiveSupportWidget.tsx`).

---

## Vulnerabilities Found & Fixed

| ID | Severity | Location | Vulnerability Found | Fix Implemented |
| :- | :--- | :--- | :--- | :--- |
| **LS-01** | **High** | `api/_lib/firebaseAdmin.ts` (`getClientIp`) | Relied directly on `x-forwarded-for`, which can be spoofed by clients if not preceded by Vercel's edge-controlled header. | Prioritized `x-vercel-forwarded-for`, then `x-real-ip`, then `x-forwarded-for`, then `req.socket?.remoteAddress`. |
| **LS-02** | **High** | `api/_lib/supportAuth.ts` (`verifyTurnstileToken`) | Checked `if (result.action && result.action !== expectedAction)` and `if (allowedHostnames.length > 0 && result.hostname && ...)`, allowing tokens missing `action` or `hostname` to pass, and did not fail closed if `TURNSTILE_HOSTNAMES` was unset in production. | Strictly enforced `result.action !== expectedAction`, required `result.hostname` to be present and in `allowedHostnames` when configured, and failed closed when `VERCEL_ENV === 'production'` and `TURNSTILE_HOSTNAMES` is empty. |
| **LS-03** | **Medium** | `api/support/messages/send.ts` | `clientMessageId` accepted arbitrary characters (only length check `min(4)`), risking Firestore document path traversal (`../`). | Enforced strict regex `/^[a-zA-Z0-9_-]{4,64}$/` on `clientMessageId`. |
| **LS-04** | **Medium** | `api/support/conversations/create.ts` | `guestPhone` lacked format validation, and HTTP `403` leaked internal `turnstileCode` details to the client. | Added phone regex `/^[0-9+\s()-]{7,25}$/` and removed `turnstileCode` from HTTP `403` responses (logged server-side in `chatAbuseLogs` only). |
| **LS-05** | **Medium** | `api/support/conversations/list.ts` | Lacked per-UID rate limiting for guest polling/listing requests and `unreadOnly` filter support. | Added persistent rate limit (`60` req/min per guest UID) and `unreadOnly` query support. |
| **LS-06** | **Medium** | `api/support/availability.ts`, `AdminSupportPage.tsx`, `LiveSupportWidget.tsx` | Admin online status could remain stale (`onlineAdminCount > 0`) if an admin closed their browser tab without toggling offline. | Added `lastOnlineHeartbeatAt` timestamp on `supportSettings/main`, a 2-minute heartbeat interval in `AdminSupportPage.tsx`, and a 5-minute freshness check in `LiveSupportWidget.tsx`. |
