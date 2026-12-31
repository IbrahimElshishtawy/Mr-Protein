# MR PROTEIN — Live Support Architecture

> **Feature:** MR PROTEIN Live Support (Guest ↔ Admin Real-Time Messaging)  
> **Independence:** Operates alongside (without replacing) WhatsApp Click-to-Chat and the Order Checkout system.

---

## 1. High-Level Architecture

- **Guest Identity:** Firebase Anonymous Authentication (`ensureAnonymousUser()` in `src/lib/firebase.ts`) creates a persistent browser session UID (`visitorUid`). Clearing browser storage or switching devices creates a new anonymous UID and does not prove human identity.
- **Bot & App Protections:**
  - **Firebase App Check (`X-Firebase-AppCheck`):** Attests that API requests originate from the authorized web app (`ReCaptchaV3Provider`).
  - **Cloudflare Turnstile:** Verifies visitor interaction on conversation start (`support_start`) and risk-triggered re-verification (`support_message`) via server-side `siteverify`.
- **Trusted Write Path:** Guests and Admins never write directly to `supportConversations` or `messages` in Firestore. All mutations go through Vercel Serverless Functions (`api/support/*`) using Firebase Admin SDK.
- **Real-Time Read Path:** Guests and Admins subscribe to Firestore via bounded `onSnapshot` listeners (`subscribeGuestConversation`, `subscribeAdminInbox`, `subscribeConversationMessages`, `subscribeInternalNotes`), with automatic unsubscribe on unmount and deduplication by document ID.

---

## 2. Firestore Data Model & Cost Profile

- `supportConversations/{conversationId}`: `visitorUid`, `guestDisplayName`, `guestPhone`, `category`, `productId`, `orderReference`, `status` (`new | open | waiting | resolved | closed`), `assignedAdminUid`, `createdAt`, `updatedAt`, `lastMessageAt`, `lastMessagePreview`, `unreadForAdmin`, `unreadForGuest`, `humanVerifiedAt`.
- `supportConversations/{conversationId}/messages/{messageId}`: `senderUid`, `senderRole` (`guest | admin | system`), `text`, `messageType` (`text`), `createdAt`, `readAt`, `clientMessageId`.
- `supportConversations/{conversationId}/internalNotes/{noteId}`: Admin-only private notes.
- `supportSettings/main`: `welcomeMessage` (`ar`/`en`), `scheduleText` (`ar`/`en`), `onlineAdminCount`.
- `supportAgents/{uid}`: Per-admin online state (`isOnline`, `updatedAt`).
- `chatRateLimits/{hash}`, `chatBlockedVisitors/{uid}`, `chatTurnstileUsed/{hash}`, `chatAbuseLogs/{id}`: Server-only anti-spam state.

**Expected Read/Write Behavior:**
- Guest listener is attached **only when the chat widget is opened**, bounded to `limit(1)` active conversation and `limit(50)` messages.
- Admin Inbox uses paginated queries (`limit(25)` incremental) and `limit(80)` messages for the selected conversation only.
