# MR PROTEIN — Order API Security Audit

> **Scope:** `api/orders/create.ts`, `api/orders/track.ts`, `api/admin/orders/update-status.ts`, `api/_lib/firebaseAdmin.ts`.

---

## 1. Vulnerabilities Discovered & Fixed

| ID | Severity | Endpoint | Vulnerability | Remediation Applied |
| :- | :--- | :--- | :--- | :--- |
| **API-01** | **Critical** | `api/orders/create.ts` | **Idempotency & Customer Counter Race Condition:** Concurrent requests with the same `idempotencyKey` could pass the pre-check simultaneously and create duplicate orders, and `ordersCount` was read outside an atomic transaction. | **Fixed:** Wrapped idempotency lock (`orderIdempotency/{sha256}`), product/settings reads, order creation, `orderStatusHistory`, and `customers.ordersCount` increment inside a single `db.runTransaction(...)`. |
| **API-02** | **High** | `api/orders/create.ts` | **Duplicate `productId` Quantity Bypass:** Sending the same `productId` multiple times in `items[]` could bypass the per-item `max(20)` quantity limit. | **Fixed:** Merged duplicate `productId` entries before transaction and rejected if merged quantity > 20 or < 1. |
| **API-03** | **Medium** | `api/orders/create.ts` | **Internal Fields in HTTP Response:** Returned full `orderData` including `adminNotes` and `idempotencyKey` in the public `201/200` response. | **Fixed:** Stripped `adminNotes` and `idempotencyKey` from the returned JSON response. |
| **API-04** | **Medium** | `api/orders/create.ts` & `track.ts` | **Weak Phone Digit Validation:** `min(8)` string length alone allowed 8 non-digit characters (e.g., `--------`). | **Fixed:** Added `hasMinimumDigits(v, 8)` refinement on `phone`, `whatsappPhone`, and tracking `phone`. |
| **API-05** | **Medium** | `api/orders/track.ts` | **Non-Constant-Time Phone Comparison:** Direct `!==` comparison on normalized phone strings. | **Fixed:** Replaced with `crypto.timingSafeEqual` via `timingSafeEqualStrings`. |
| **API-06** | **Low** | `api/_lib/firebaseAdmin.ts` | **Non-CSPRNG Order Reference:** Used `Math.random()` for `generateOrderRef()`. | **Fixed:** Replaced with `crypto.randomInt(1000, 10000)`. |
| **API-07** | **Medium** | `api/admin/orders/update-status.ts` | **Non-Transactional Status Update:** Order read and update + history append were not wrapped in a transaction. | **Fixed:** Wrapped read, update, and `orderStatusHistory` write inside `db.runTransaction(...)`. |

---

## 2. Automated API Security Test Coverage (`src/__tests__/apiOrders.test.ts`)

All 7 API security tests passed (`vitest run`):
1. Server-side price recalculation (ignores client-injected `unitPrice: 1, total: 2` and computes `800 + 50 = 850`).
2. Rejects negative quantities, missing products, unpublished products, and `out_of_stock` products (`400`).
3. Enforces idempotency on duplicate submissions (returns `200` with existing order; `orders` count remains `1`).
4. Rejects phone numbers with fewer than 8 digits (`400`).
5. Enforces rate limiting after 10 requests/minute (`429`).
6. Blocks unauthorized tracking (`404` on mismatched phone) and strips `customer` PII & `adminNotes` on authorized tracking (`200`).
7. Blocks unauthenticated/non-admin status updates (`403`) and records `orderStatusHistory` for verified admin (`200`).

**Remaining Note:** Rate limiting (`rateBuckets` in `api/_lib/firebaseAdmin.ts`) is in-memory per serverless instance; for high-traffic multi-instance production, consider Upstash Redis / Vercel KV rate limiting.
