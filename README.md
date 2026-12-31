# MR PROTEIN

Premium haircare products showcase, catalog management, and WhatsApp Business concierge order platform built with **React, TypeScript, Vite, Tailwind CSS, Framer Motion, GSAP, Firebase, and Vercel Serverless Functions**.

---

## 1. Local Development

```bash
npm install
cp .env.example .env.local
# Fill in your Firebase public keys and Admin SDK keys in .env.local
npm run dev
```

## 2. Image Optimization Pipeline

Original product images live untouched in `منتجات الشعر/`. To regenerate optimized WebP and JPEG variants into `public/images/products/`:

```bash
npm run optimize:images
```

## 3. Firebase Setup & Security Rules Deployment

1. Create a Firebase project and enable **Authentication (Email/Password)**, **Cloud Firestore**, **Firebase Storage**, and optionally **App Check (reCAPTCHA v3)**.
2. Deploy Firestore Rules, Indexes, and Storage Rules:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
3. Provision an authorized admin user (never commit service account keys):
   ```bash
   FIREBASE_PROJECT_ID=... \
   FIREBASE_CLIENT_EMAIL=... \
   FIREBASE_PRIVATE_KEY="..." \
   ADMIN_EMAIL=admin@yourdomain.com \
   node scripts/provision-admin.mjs
   ```
4. Seed initial `siteSettings/main` document:
   ```bash
   FIREBASE_PROJECT_ID=... \
   FIREBASE_CLIENT_EMAIL=... \
   FIREBASE_PRIVATE_KEY="..." \
   node scripts/seed-firestore.mjs
   ```

## 4. Vercel Deployment

1. Connect the GitHub repository to Vercel.
2. Add all variables from `.env.example` in **Vercel Project Settings -> Environment Variables**:
   - `VITE_FIREBASE_*` for the frontend build.
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` as **Server-Only** environment variables for `/api/*` Serverless Functions.
3. Deploy via `vercel --prod` or push to `main`.

## 5. Quality Checks

```bash
npm run typecheck
npm run test
npm run build
```
