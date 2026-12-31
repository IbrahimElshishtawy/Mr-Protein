# MR PROTEIN — Live Support Security Model

---

## 1. Defense-in-Depth Controls

| Layer | Control | Enforcement |
| :--- | :--- | :--- |
| **App Attestation** | Firebase App Check (`X-Firebase-AppCheck`) | Verified on every `/api/support/*` endpoint via `getAppCheck(getAdminApp()).verifyToken(token, { consume: true })`. Missing/invalid tokens return `403`. |
| **Authentication** | Firebase ID Token (`Authorization: Bearer`) | Verified server-side via `verifyIdToken(token, true)` in `api/_lib/supportAuth.ts`. Never trusts client-supplied UIDs. |
| **Human Interaction** | Cloudflare Turnstile (`siteverify`) | Verified server-side on conversation creation (`support_start`) and risk-threshold re-verification (`support_message`). Enforces 5-minute `challenge_ts` lifetime and atomic `chatTurnstileUsed/{sha256}` replay rejection. |
| **Authorization** | Ownership + Admin Custom Claims | Guests can read/send only in conversations where `visitorUid == authUser.uid`. Admin actions (`update-status`, `assign`, `block`, `notes`, `availability`) require `admin === true || role === 'admin'`. |
| **Firestore Rules** | Zero direct client writes | `supportConversations`, `messages`, `internalNotes`, `supportAgents`, `chatRateLimits`, `chatBlockedVisitors`, `chatTurnstileUsed`, `chatAbuseLogs` all deny direct client writes (`allow write: if false;`). `internalNotes` is readable only by admins. |
| **Anti-Spam** | Persistent Rate Limits & Cooldown | `chatRateLimits` enforces 5 new conversations/hour per UID, 15/hour per IP, 20 messages/10 min per UID, `1500ms` cooldown between messages, `1000` char max length, `clientMessageId` deduplication, and `chatBlockedVisitors` enforcement. |

---

## 2. Explicit Security Boundaries

- Neither Anonymous Auth, App Check, nor Turnstile guarantees 100% that a visitor is human; they raise abuse cost and enforce server-controlled quotas.
- Turnstile tokens are never stored permanently on `supportConversations` (only a short-lived SHA-256 hash in `chatTurnstileUsed` to prevent replay).
- Internal admin notes live in `internalNotes` subcollection and are never returned to guest clients.
