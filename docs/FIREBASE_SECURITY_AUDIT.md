# MR PROTEIN — Firebase Security Audit

> **Scope:** `firestore.rules`, `storage.rules`, `firestore.indexes.json`, `src/lib/firebase.ts`, `src/services/catalogService.ts`, `src/services/orderService.ts`, `src/services/adminService.ts`, `api/_lib/firebaseAdmin.ts`.

---

## 1. Findings & Remediation

| ID | Severity | Component | Finding | Status |
| :- | :--- | :--- | :--- | :--- |
| **FB-01** | **High** | `firestore.rules` (`isValidOrder`) | `api/orders/create.ts` writes `idempotencyKey` and `productIds` to `orders/{orderId}`, but `isValidOrder(data)` used `hasOnlyAllowedFields(...)` without listing those two fields. Any subsequent client-side admin update on an order created by the API would have failed schema validation. | **Fixed** (via `firestore-rules-author`: added optional `idempotencyKey` and `productIds` to `isValidOrder`). |
| **FB-02** | **High** | `storage.rules` | `contentType.matches('image/.*')` permitted `image/svg+xml`, which can execute embedded JavaScript (Stored XSS) if served directly. Also `allow write` did not separate `delete` where `request.resource` is null. | **Fixed** in `storage.rules`: restricted `create, update` to `['image/jpeg', 'image/png', 'image/webp', 'image/avif']` and added explicit `allow delete: if isAdmin();`. |
| **FB-03** | **Medium** | `firestore.rules` (`orderIdempotency`) | Added dedicated `orderIdempotency/{keyHash}` lock collection for transactional duplicate prevention; needed explicit deny-all rule so clients cannot read/write locks. | **Fixed** (via `firestore-rules-author`: `match /orderIdempotency/{keyHash} { allow read, write: if false; }`). |
| **FB-04** | **Info** | `src/lib/firebase.ts` | Client SDK uses public `VITE_FIREBASE_*` keys, optional App Check (`ReCaptchaV3Provider`), and never embeds Admin SDK credentials. | **Verified Safe** |
| **FB-05** | **Info** | `firestore.rules` (RBAC & Privacy) | `isAdmin()` checks `request.auth.token.admin == true || request.auth.token.role == 'admin'` (custom claims only). `orders`, `customers`, `orderStatusHistory`, `adminUsers` are locked from public access; `products`, `categories`, `collections`, `bundles`, `articles`, `testimonials` require `published == true`. | **Verified Safe** |

---

## 2. Firebase Emulator Verification Status

- **Checked Prerequisites:** `firebase-tools` (`15.30.0`) and OpenJDK `25.0.3` are installed, **however** `/home/ibrahim-elshishtawy/.cache/firebase/emulators` does not exist (`NO_EMULATOR_CACHE`) and no active Firebase project is configured in `.firebaserc`.
- **Action Required:** Before production deployment, run `firebase emulators:start --only firestore,storage` (which downloads the emulator JARs once) and execute rules unit tests against the live emulator.
