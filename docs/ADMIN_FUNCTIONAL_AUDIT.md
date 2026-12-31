# MR PROTEIN — Admin Dashboard Functional Audit

> **Scope:** `/admin/login` and all 11 protected routes under `/admin/*` (`dashboard`, `orders`, `products`, `categories`, `collections`, `bundles`, `customers`, `media`, `content`, `promotions`, `settings`).

---

## 1. Authentication & Authorization
- **Verified:** `AdminRoute.tsx` and `AuthContext.tsx` verify `firebaseUser.getIdTokenResult(true)` custom claims (`claims.admin === true || claims.role === 'admin'`). Non-admin users are signed out on login attempt.
- **Verified:** `AdminOrdersPage.tsx` calls `/api/admin/orders/update-status` with `Bearer <idToken>`, which verifies the token server-side via Firebase Admin SDK (`verifyIdToken(token, true)`).

---

## 2. Incomplete Features Found & Fixed

| Admin Module | Defect Found | Fix Implemented |
| :--- | :--- | :--- |
| `AdminLayout.tsx` | Mobile header lacked a navigation drawer, making admin sections inaccessible on mobile screens. | Added responsive mobile slide-over drawer with all 11 navigation links. |
| `AdminOrdersPage.tsx` | Had status filter only; lacked search by `orderRef`, customer name, or phone. | Added live search input filtering by `orderRef`, `customerName`, `phone`, and `city`. |
| `AdminProductsPage.tsx` | Form was missing `slug`, `categoryId`, `sizeText`, `compareAtPrice`, `shortDescription`, `fullInci`, `published`/`isBestSeller`/`isFeatured` toggles, and delete confirmation. | Added all missing editable fields, automatic `missingFields` calculation, and `window.confirm` delete guard. |
| `AdminCategoriesPage.tsx` / `Collections` / `Bundles` | Supported Create + Delete only; lacked Edit mode and delete confirmation. | Added inline Edit mode and `window.confirm` delete guards. |
| `AdminContentPage.tsx` | Testimonials section was read-only (no create/delete form) and Articles lacked Edit mode. | Added full Testimonials CRUD form/list and Article Edit mode. |
| `AdminSettingsPage.tsx` | Missing fields for `brandName`, `whatsappBusinessHours`, `heroTitle`, social links, and empty `whatsappNumber` warning. | Added all fields and an explicit warning banner when `whatsappNumber` is unset. |

---

## 3. Remaining Operational Limitations
- Live Firestore reads/writes in `/admin/*` require a configured Firebase project and an admin account provisioned via `scripts/provision-admin.mjs`.
- `AdminMediaPage.tsx` lists the 15 static draft thumbnails alongside newly uploaded Storage URLs; listing all historical files in Firebase Storage requires `listAll` if needed in future iterations.
