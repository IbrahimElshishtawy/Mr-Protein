# MR PROTEIN — Live Support Test & Verification Report

> **Date:** 2026-12-31  
> **Status:** All unit, security, TypeScript, and production build checks passed locally. Live Firebase Emulator & live Turnstile Siteverify integration remain pending external setup.

---

## 1. Executed Checks & Actual Results

| Check | Command | Result | Scope |
| :--- | :--- | :--- | :--- |
| TypeScript | `npm run typecheck` | **PASSED** (0 errors) | Full `src/` and `api/` codebase |
| Unit & Security Suite | `npm run test` | **PASSED** (7/7 files, 26/26 tests) | Includes 6 new Live Support security tests in `src/__tests__/liveSupport.test.ts` |
| Production Build | `npm run build` | **PASSED** (built in 2.51s) | Includes code-split `AdminSupportPage` and `LiveSupportWidget` |
| Firebase Emulator Suite | Checked `~/.cache/firebase/emulators` | **NOT RUN** (`NO_EMULATOR_CACHE`, unauthenticated rules deploy) | Emulator JARs not cached offline; must run `firebase emulators:start --only firestore,auth` once authenticated/online |

---

## 2. Live Support Security Scenarios Verified (`src/__tests__/liveSupport.test.ts`)

1. Missing or invalid `X-Firebase-AppCheck` header rejected (`403`).
2. Unauthenticated guest requests rejected (`401`).
3. Invalid Turnstile token, expired Turnstile token (> 5 min `challenge_ts`), and reused Turnstile token all rejected (`403`).
4. Guest isolation: Guest 2 cannot list or send messages to Guest 1's conversation (`200` empty list / `403` write denied).
5. Unauthorized admin operations (`update-status`, `block`, `notes`, `availability`) rejected for guest tokens (`403`).
6. Message deduplication (`clientMessageId`), `1500ms` cooldown (`429`), bilingual AR/EN admin replies, availability toggle (`onlineAdminCount`), status transitions, and visitor blocking (`403` on subsequent create) all verified.
