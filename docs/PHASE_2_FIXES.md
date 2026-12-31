# MR PROTEIN — Phase 2 Fixes & Verification Log

> **Date:** 2026-12-31  
> **All fixes verified with:** `npm run typecheck`, `npm run test` (6 suites / 20 tests), and `npm run build`.

---

## 1. Security & Backend Fixes
1. **`api/_lib/firebaseAdmin.ts`:** Replaced `Math.random()` with `crypto.randomInt(1000, 10000)`, added SHA-256 `hashIdempotencyKey`, `timingSafeEqualStrings`, `hasMinimumDigits`, `getClientIp`, and clean test-injection hooks (`setAdminDbForTests`, `setAdminAuthVerifierForTests`, `resetRateLimitForTests`).
2. **`api/orders/create.ts`:** Wrapped order creation, idempotency lock (`orderIdempotency/{keyHash}`), product/settings reads, `orderStatusHistory`, and `customers` increment inside `db.runTransaction(...)`; merged duplicate `productId` quantities; enforced 8-digit phone validation; stripped `adminNotes` and `idempotencyKey` from HTTP responses.
3. **`api/orders/track.ts`:** Enforced 8-digit phone validation and `timingSafeEqualStrings` comparison.
4. **`api/admin/orders/update-status.ts`:** Wrapped status update and `orderStatusHistory` append inside `db.runTransaction(...)`.
5. **`storage.rules`:** Blocked SVG uploads (`image/svg+xml`) by restricting `create, update` to `image/jpeg`, `image/png`, `image/webp`, `image/avif`, and separated `allow delete: if isAdmin();`.
6. **`firestore.rules`:** Updated `isValidOrder` (via `firestore-rules-author`) to allow optional `idempotencyKey` and `productIds`, and added `match /orderIdempotency/{keyHash} { allow read, write: if false; }`.

## 2. Frontend & Admin Fixes
1. **`src/pages/CollectionsPage.tsx`:** Synced `selectedCategory` and `selectedCollection` with `searchParams` and added active collection header/clear button.
2. **`src/pages/OffersBundlesPage.tsx`:** Guarded empty `productIds` link and included bundle name in WhatsApp inquiry message.
3. **`src/pages/admin/AdminLayout.tsx`:** Added responsive mobile navigation drawer.
4. **`src/pages/admin/AdminOrdersPage.tsx`:** Added search input by `orderRef`, customer name, phone, or city.
5. **`src/pages/admin/AdminProductsPage.tsx`:** Added full editable product fields (`slug`, `categoryId`, `sizeText`, `compareAtPrice`, `shortDescription`, `fullInci`, `published`/`isBestSeller`/`isFeatured`) and delete confirmation.
6. **`src/pages/admin/AdminCategoriesPage.tsx`, `AdminCollectionsPage.tsx`, `AdminBundlesPage.tsx`:** Added Edit mode and delete confirmation.
7. **`src/pages/admin/AdminContentPage.tsx`:** Added Testimonials CRUD and Article Edit mode.
8. **`src/pages/admin/AdminSettingsPage.tsx`:** Added `brandName`, `whatsappBusinessHours`, `heroTitle`, social URLs, and empty WhatsApp number warning.

## 3. New Automated Tests Added
- `src/__tests__/apiOrders.test.ts` (7 tests covering Order API security, validation, idempotency, rate limiting, tracking privacy, and admin RBAC).
- `src/__tests__/routes.test.tsx` (2 tests verifying all 60 optimized image files for the 15 products exist on disk and core customer pages render in Arabic RTL).
