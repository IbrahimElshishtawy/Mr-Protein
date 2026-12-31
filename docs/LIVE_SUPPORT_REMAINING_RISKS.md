# MR PROTEIN — Phase 3: Live Support Remaining Risks & Pre-Production Actions

---

## 1. Remaining Operational & Security Risks

1. **Live Two-Browser E2E Not Yet Executed:**
   - Firestore Security Rules were verified on the **real Firebase Firestore Emulator**, and API handlers were verified with transactional unit tests, **but** an interactive two-browser E2E session (Browser A Anonymous Guest ↔ Browser B Admin on `/admin/support`) with real `onSnapshot`, real Cloudflare Turnstile widget, and real Firebase App Check tokens has not yet been executed.
2. **External Credentials Not Yet Provisioned on Vercel / Firebase:**
   - `TURNSTILE_SECRET_KEY`, `VITE_TURNSTILE_SITE_KEY`, `TURNSTILE_HOSTNAMES`, `VITE_FIREBASE_RECAPTCHA_SITE_KEY`, and Firebase Admin SDK service account variables (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) must be configured in Vercel before Live Support API routes can run in production.
   - Anonymous Authentication and App Check (reCAPTCHA v3) must be enabled in Firebase Console (`mr-protein-eg`), and `firestore.rules` + `firestore.indexes.json` must be deployed.
3. **Admin Heartbeat Cleanup on Sudden Tab Close:**
   - `LiveSupportWidget.tsx` already ignores stale heartbeats older than 5 minutes (`lastOnlineHeartbeatAt`), preventing permanent false-online indicators, though `onlineAdminCount` only decrements when an admin clicks Offline or logs out cleanly.
4. **TTL Cleanup for Anti-Spam Collections:**
   - `chatTurnstileUsed`, `chatRateLimits`, and `chatAbuseLogs` accumulate small documents over time; configuring a Firestore TTL policy on `expiresAt` (for `chatTurnstileUsed`) is recommended post-launch.
