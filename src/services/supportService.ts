import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  ensureAnonymousUser,
  getAppCheckTokenHeader,
  isFirebaseConfigured,
} from '@/lib/firebase';
import type {
  SupportCategory,
  SupportConversation,
  SupportConversationStatus,
  SupportInternalNote,
  SupportMessage,
  SupportSettings,
} from '@/types';

export const DEFAULT_SUPPORT_SETTINGS: SupportSettings = {
  welcomeMessage: {
    ar: 'مرحبًا بك في الدعم المباشر لـ MR PROTEIN. كيف يمكننا مساعدتك اليوم؟',
    en: 'Welcome to MR PROTEIN Live Support. How can we assist you today?',
  },
  scheduleText: {
    ar: 'يوميًا من 10:00 صباحًا حتى 10:00 مساءً',
    en: 'Daily from 10:00 AM to 10:00 PM',
  },
  onlineAdminCount: 0,
};

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const user = auth?.currentUser || (await ensureAnonymousUser());
  const idToken = await user.getIdToken();
  const appCheckToken = await getAppCheckTokenHeader();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
  if (appCheckToken) {
    headers['X-Firebase-AppCheck'] = appCheckToken;
  }
  return headers;
}

export class SupportApiError extends Error {
  status: number;
  requiresTurnstile?: boolean;
  constructor(message: string, status: number, requiresTurnstile?: boolean) {
    super(message);
    this.status = status;
    this.requiresTurnstile = requiresTurnstile;
  }
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = await buildAuthHeaders();
  const res = await fetch(url, {
    ...init,
    headers: { ...headers, ...(init?.headers || {}) },
  });
  const data = (await res.json()) as T & { error?: string; requiresTurnstile?: boolean };
  if (!res.ok) {
    throw new SupportApiError(
      data.error || 'تعذر إتمام الطلب.',
      res.status,
      data.requiresTurnstile
    );
  }
  return data;
}

export async function createSupportConversation(payload: {
  turnstileToken: string;
  category: SupportCategory;
  guestDisplayName?: string;
  guestPhone?: string;
  productId?: string;
  orderReference?: string;
  initialMessage: string;
}): Promise<SupportConversation> {
  const data = await apiRequest<{ conversation: SupportConversation }>(
    '/api/support/conversations/create',
    { method: 'POST', body: JSON.stringify(payload) }
  );
  return data.conversation;
}

export async function sendSupportMessage(payload: {
  conversationId: string;
  text: string;
  clientMessageId?: string;
  turnstileToken?: string;
}): Promise<SupportMessage> {
  const data = await apiRequest<{ message: SupportMessage }>('/api/support/messages/send', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.message;
}

export async function listSupportConversations(
  status = 'all',
  maxItems = 25
): Promise<SupportConversation[]> {
  const params = new URLSearchParams({ status, limit: String(maxItems) });
  const data = await apiRequest<{ conversations: SupportConversation[] }>(
    `/api/support/conversations/list?${params.toString()}`,
    { method: 'GET' }
  );
  return data.conversations;
}

export async function markConversationRead(conversationId: string): Promise<void> {
  await apiRequest('/api/support/conversations/mark-read', {
    method: 'POST',
    body: JSON.stringify({ conversationId }),
  });
}

export async function updateConversationStatus(
  conversationId: string,
  status: SupportConversationStatus
): Promise<void> {
  await apiRequest('/api/support/conversations/update-status', {
    method: 'POST',
    body: JSON.stringify({ conversationId, status }),
  });
}

export async function assignConversation(
  conversationId: string,
  assignedAdminUid: string | null
): Promise<void> {
  await apiRequest('/api/support/conversations/assign', {
    method: 'POST',
    body: JSON.stringify({ conversationId, assignedAdminUid }),
  });
}

export async function blockConversationVisitor(
  conversationId: string,
  blocked: boolean,
  reason?: string
): Promise<void> {
  await apiRequest('/api/support/conversations/block', {
    method: 'POST',
    body: JSON.stringify({ conversationId, blocked, reason }),
  });
}

export async function addInternalNote(
  conversationId: string,
  text: string
): Promise<SupportInternalNote> {
  const data = await apiRequest<{ note: SupportInternalNote }>(
    '/api/support/conversations/notes',
    { method: 'POST', body: JSON.stringify({ conversationId, text }) }
  );
  return data.note;
}

export async function setAdminAvailability(isOnline: boolean): Promise<{ onlineAdminCount: number }> {
  return apiRequest('/api/support/availability', {
    method: 'POST',
    body: JSON.stringify({ isOnline }),
  });
}

export async function saveSupportSettings(settings: Partial<SupportSettings>): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'supportSettings', 'main'),
    { ...settings, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export function subscribeSupportSettings(
  onData: (settings: SupportSettings) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onData(DEFAULT_SUPPORT_SETTINGS);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'supportSettings', 'main'),
    (snap) => {
      if (snap.exists()) {
        onData({ ...DEFAULT_SUPPORT_SETTINGS, ...(snap.data() as Partial<SupportSettings>) });
      } else {
        onData(DEFAULT_SUPPORT_SETTINGS);
      }
    },
    () => onData(DEFAULT_SUPPORT_SETTINGS)
  );
}

export function subscribeGuestConversation(
  visitorUid: string,
  onData: (conv: SupportConversation | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) return () => {};
  const q = query(
    collection(db, 'supportConversations'),
    where('visitorUid', '==', visitorUid),
    orderBy('lastMessageAt', 'desc'),
    limit(1)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData(null);
      } else {
        const d = snap.docs[0];
        onData({ id: d.id, ...(d.data() as Omit<SupportConversation, 'id'>) });
      }
    },
    (err) => onError?.(err)
  );
}

export function subscribeAdminInbox(
  statusFilter: string,
  pageLimit: number,
  onData: (convs: SupportConversation[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) return () => {};
  const base = collection(db, 'supportConversations');
  const q =
    statusFilter === 'all'
      ? query(base, orderBy('lastMessageAt', 'desc'), limit(pageLimit))
      : statusFilter === 'unread'
        ? query(base, where('unreadForAdmin', '>', 0), orderBy('unreadForAdmin', 'desc'), orderBy('lastMessageAt', 'desc'), limit(pageLimit))
        : query(base, where('status', '==', statusFilter), orderBy('lastMessageAt', 'desc'), limit(pageLimit));

  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportConversation, 'id'>) })));
    },
    (err) => onError?.(err)
  );
}

export function subscribeConversationMessages(
  conversationId: string,
  pageLimit: number,
  onData: (messages: SupportMessage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) return () => {};
  const q = query(
    collection(db, 'supportConversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(pageLimit)
  );
  return onSnapshot(
    q,
    (snap) => {
      const seen = new Set<string>();
      const list: SupportMessage[] = [];
      for (const d of snap.docs) {
        if (!seen.has(d.id)) {
          seen.add(d.id);
          list.push({ id: d.id, ...(d.data() as Omit<SupportMessage, 'id'>) });
        }
      }
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export function subscribeInternalNotes(
  conversationId: string,
  onData: (notes: SupportInternalNote[]) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) return () => {};
  const q = query(
    collection(db, 'supportConversations', conversationId, 'internalNotes'),
    orderBy('createdAt', 'desc'),
    limit(30)
  );
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportInternalNote, 'id'>) })));
  });
}
