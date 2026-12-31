import type { LocalizedText } from './index';

export type SupportCategory =
  | 'product_inquiry'
  | 'product_availability'
  | 'order_followup'
  | 'delivery_inquiry'
  | 'complaint'
  | 'other';

export type SupportConversationStatus =
  | 'new'
  | 'open'
  | 'waiting'
  | 'resolved'
  | 'closed';

export type SupportSenderRole = 'guest' | 'admin' | 'system';

export interface SupportConversation {
  id: string;
  visitorUid: string;
  guestDisplayName: string;
  guestPhone?: string;
  category: SupportCategory;
  productId?: string;
  orderReference?: string;
  status: SupportConversationStatus;
  assignedAdminUid?: string | null;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
  lastMessagePreview: string;
  unreadForAdmin: number;
  unreadForGuest: number;
  humanVerifiedAt: string;
}

export interface SupportMessage {
  id: string;
  clientMessageId?: string;
  senderUid: string;
  senderRole: SupportSenderRole;
  text: string;
  messageType: 'text';
  createdAt: string;
  readAt?: string | null;
}

export interface SupportInternalNote {
  id: string;
  authorUid: string;
  authorEmail?: string;
  text: string;
  createdAt: string;
}

export interface SupportSettings {
  welcomeMessage: LocalizedText;
  scheduleText: LocalizedText;
  onlineAdminCount: number;
  lastOnlineHeartbeatAt?: string;
  updatedAt?: string;
}

export interface SupportAgent {
  uid: string;
  email?: string;
  isOnline: boolean;
  updatedAt: string;
}
