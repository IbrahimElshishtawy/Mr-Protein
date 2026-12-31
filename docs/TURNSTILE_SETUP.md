# MR PROTEIN — Cloudflare Turnstile & App Check Setup Guide

---

## 1. Cloudflare Turnstile Setup

1. Log in to the **Cloudflare Dashboard → Turnstile → Add Widget**.
2. Set Widget Mode to **Managed** and add your domains:
   - Production: `mr-protein.vercel.app` (and any custom domain)
   - Local development: `localhost`, `127.0.0.1`
3. Copy the **Site Key** and **Secret Key**.
4. Configure environment variables:
   - **Frontend (`.env.local` & Vercel):**
     - `VITE_TURNSTILE_SITE_KEY=<your-site-key>`
   - **Server-Only (Vercel Environment Variables — NEVER prefix with `VITE_`):**
     - `TURNSTILE_SECRET_KEY=<your-secret-key>`
     - `TURNSTILE_HOSTNAMES=mr-protein.vercel.app` (do NOT include `localhost` in production `TURNSTILE_HOSTNAMES`).

---

## 2. Firebase Anonymous Auth & App Check Setup

1. In **Firebase Console → Authentication → Sign-in method**, enable **Anonymous** (in addition to Email/Password for Admins).
2. In **Firebase Console → App Check**, register your web app with **reCAPTCHA v3** and set:
   - `VITE_FIREBASE_RECAPTCHA_SITE_KEY=<your-recaptcha-v3-site-key>`
3. Deploy updated rules and composite indexes:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes --project mr-protein-eg
   ```
