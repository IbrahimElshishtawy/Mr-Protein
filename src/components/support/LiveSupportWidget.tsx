import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, MessageSquareText, Minimize2, Send, ShieldCheck, X } from 'lucide-react';
import { useBag } from '@/contexts/BagContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { ensureAnonymousUser, isFirebaseConfigured } from '@/lib/firebase';
import { buildGeneralConsultationMessage, buildWhatsAppUrl } from '@/services/whatsappService';
import {
  createSupportConversation,
  DEFAULT_SUPPORT_SETTINGS,
  markConversationRead,
  sendSupportMessage,
  subscribeConversationMessages,
  subscribeGuestConversation,
  subscribeSupportSettings,
  SupportApiError,
} from '@/services/supportService';
import type { SupportCategory, SupportConversation, SupportMessage, SupportSettings } from '@/types';
import { TurnstileWidget } from './TurnstileWidget';
import { Button } from '@/components/ui/Button';

const CATEGORIES: Array<{ value: SupportCategory; ar: string; en: string }> = [
  { value: 'product_inquiry', ar: 'استفسار عن منتج', en: 'Product Inquiry' },
  { value: 'product_availability', ar: 'توفر منتج', en: 'Product Availability' },
  { value: 'order_followup', ar: 'متابعة طلب', en: 'Order Follow-up' },
  { value: 'delivery_inquiry', ar: 'استفسار عن التوصيل', en: 'Delivery Inquiry' },
  { value: 'complaint', ar: 'شكوى أو ملاحظة', en: 'Complaint' },
  { value: 'other', ar: 'أخرى', en: 'Other' },
];

export function LiveSupportWidget() {
  const { isDrawerOpen } = useBag();
  const { lang } = useLanguage();
  const { settings: siteSettings } = useSiteSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [anonDisabled, setAnonDisabled] = useState(false);
  const [visitorUid, setVisitorUid] = useState<string | null>(null);
  const [settings, setSettings] = useState<SupportSettings>(DEFAULT_SUPPORT_SETTINGS);
  const [conversation, setConversation] = useState<SupportConversation | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Start form fields
  const [guestDisplayName, setGuestDisplayName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [category, setCategory] = useState<SupportCategory>('product_inquiry');
  const [productId, setProductId] = useState('');
  const [orderReference, setOrderReference] = useState('');
  const [initialMessage, setInitialMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  // Active chat composer
  const [replyText, setReplyText] = useState('');
  const [requiresTurnstile, setRequiresTurnstile] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const handleTurnstileToken = useCallback((token: string | null) => {
    setTurnstileToken(token);
  }, []);

  useEffect(() => {
    const unsub = subscribeSupportSettings(setSettings);
    return () => unsub();
  }, []);

  // Initialize Anonymous Auth + Guest Conversation listener only when opened
  useEffect(() => {
    if (!isOpen || !isFirebaseConfigured) return;
    let active = true;
    let unsubConv = () => {};

    void ensureAnonymousUser()
      .then((user) => {
        if (!active) return;
        setVisitorUid(user.uid);
        unsubConv = subscribeGuestConversation(
          user.uid,
          (conv) => setConversation(conv),
          (err) => setError(err.message)
        );
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('admin-restricted-operation')) {
          setAnonDisabled(true);
          setError(
            lang === 'ar'
              ? 'الدردشة الفورية قيد التفعيل حاليًا. يمكنكِ التواصل معنا مباشرة عبر WhatsApp Business.'
              : 'Live chat is being activated. Please contact us directly via WhatsApp Business.'
          );
        } else {
          setError(msg || 'تعذر بدء جلسة الدعم.');
        }
      });

    return () => {
      active = false;
      unsubConv();
    };
  }, [isOpen]);

  // Subscribe to messages for the active conversation only
  useEffect(() => {
    if (!isOpen || !conversation?.id) return;
    const unsub = subscribeConversationMessages(
      conversation.id,
      50,
      (list) => {
        setMessages(list);
        if (conversation.unreadForGuest > 0) {
          void markConversationRead(conversation.id).catch(() => {});
        }
      },
      (err) => setError(err.message)
    );
    return () => unsub();
  }, [isOpen, conversation?.id, conversation?.unreadForGuest]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages.length, isOpen]);

  // Escape key closes/minimizes widget
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleStartConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!turnstileToken) {
      setError(lang === 'ar' ? 'يرجى إتمام التحقق البشري أولاً.' : 'Please complete human verification first.');
      return;
    }
    if (!initialMessage.trim()) return;

    setLoading(true);
    try {
      const conv = await createSupportConversation({
        turnstileToken,
        category,
        guestDisplayName,
        guestPhone,
        productId,
        orderReference,
        initialMessage: initialMessage.trim(),
      });
      setConversation(conv);
      setInitialMessage('');
      setTurnstileToken(null);
      setTurnstileReset((n) => n + 1);
    } catch (err) {
      setTurnstileReset((n) => n + 1);
      setError(err instanceof Error ? err.message : 'تعذر بدء المحادثة.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversation || !replyText.trim()) return;
    if (requiresTurnstile && !turnstileToken) {
      setError(lang === 'ar' ? 'يرجى إتمام التحقق البشري للمتابعة.' : 'Please complete verification to continue.');
      return;
    }

    setError('');
    setLoading(true);
    const clientMessageId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      await sendSupportMessage({
        conversationId: conversation.id,
        text: replyText.trim(),
        clientMessageId,
        ...(turnstileToken ? { turnstileToken } : {}),
      });
      setReplyText('');
      setRequiresTurnstile(false);
      setTurnstileToken(null);
    } catch (err) {
      if (err instanceof SupportApiError && err.requiresTurnstile) {
        setRequiresTurnstile(true);
        setTurnstileReset((n) => n + 1);
      }
      setError(err instanceof Error ? err.message : 'تعذر إرسال الرسالة.');
    } finally {
      setLoading(false);
    }
  };

  const hasFreshHeartbeat = Boolean(
    settings.lastOnlineHeartbeatAt &&
      !Number.isNaN(Date.parse(settings.lastOnlineHeartbeatAt)) &&
      Date.now() - Date.parse(settings.lastOnlineHeartbeatAt) < 5 * 60 * 1000
  );
  const isOnline = settings.onlineAdminCount > 0 && hasFreshHeartbeat;

  if (isDrawerOpen) return null;

  return (
    <div className="fixed bottom-5 end-5 z-40">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={lang === 'ar' ? 'فتح الدعم المباشر' : 'Open Live Support'}
          className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full border border-brand-gold bg-brand-brown px-5 py-3 text-sm font-medium text-brand-canvas shadow-editorial transition-transform duration-200 hover:scale-[1.02]"
        >
          <MessageSquareText className="h-5 w-5 text-brand-gold" />
          <span>{lang === 'ar' ? 'الدعم المباشر' : 'Live Support'}</span>
          {conversation && conversation.unreadForGuest > 0 && (
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-gold px-1.5 text-[11px] font-bold text-brand-brown">
              {conversation.unreadForGuest}
            </span>
          )}
        </button>
      ) : (
        <section
          aria-label={lang === 'ar' ? 'نافذة الدعم المباشر' : 'Live Support Chat'}
          className="flex h-[540px] max-h-[82vh] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[4px] border border-brand-gold/40 bg-brand-canvas shadow-editorial"
        >
          {/* Header */}
          <header className="flex items-center justify-between border-b border-brand-gold/25 bg-brand-brown px-4 py-3 text-brand-canvas">
            <div>
              <h2 className="text-sm font-semibold text-brand-gold">MR PROTEIN LIVE SUPPORT</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-brand-canvas/80">
                <span className={`h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-brand-taupe'}`} />
                <span>
                  {isOnline
                    ? lang === 'ar'
                      ? 'فريق الدعم متاح الآن'
                      : 'Support is online'
                    : lang === 'ar'
                      ? `غير متصل حاليًا (${settings.scheduleText.ar})`
                      : `Offline (${settings.scheduleText.en})`}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={lang === 'ar' ? 'تصغير المحادثة' : 'Minimize chat'}
                className="inline-flex h-9 w-9 items-center justify-center text-brand-canvas/80 hover:text-brand-gold"
              >
                <Minimize2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                className="inline-flex h-9 w-9 items-center justify-center text-brand-canvas/80 hover:text-brand-gold"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {!isFirebaseConfigured ? (
            <div className="flex flex-1 items-center justify-center p-6 text-center text-xs text-brand-taupe">
              {lang === 'ar'
                ? 'خدمة الدعم المباشر تتطلب تهيئة Firebase أولاً.'
                : 'Live support requires Firebase configuration.'}
            </div>
          ) : !conversation ? (
            /* Start Conversation View */
            <form onSubmit={handleStartConversation} className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              <div className="rounded-[2px] border border-brand-border bg-brand-surface p-3 text-brand-brown">
                <p>{settings.welcomeMessage[lang]}</p>
                <p className="mt-1.5 text-[10px] text-brand-taupe">
                  {lang === 'ar'
                    ? 'تُحفظ جلسة المحادثة في هذا المتصفح؛ مسح بيانات المتصفح أو استخدام جهاز آخر قد يفقد سجل المحادثة.'
                    : 'Your chat session is tied to this browser; clearing browser data or switching devices may lose session access.'}
                </p>
              </div>

              {error && (
                <div className="space-y-2 border border-brand-error bg-brand-error/10 p-2.5 text-brand-error">
                  <p>{error}</p>
                  {(anonDisabled || !import.meta.env.VITE_TURNSTILE_SITE_KEY) && (
                    <a
                      href={buildWhatsAppUrl(
                        siteSettings.whatsappNumber,
                        buildGeneralConsultationMessage(lang)
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-[2px] border border-brand-gold-accessible bg-brand-canvas px-3 py-2 text-xs font-medium text-brand-brown hover:bg-brand-surface"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {lang === 'ar' ? 'تواصلي عبر WhatsApp Business' : 'Chat on WhatsApp Business'}
                    </a>
                  )}
                </div>
              )}

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportCategory)}
                className="h-10 w-full border border-brand-border bg-brand-canvas px-2.5 text-xs"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c[lang]}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder={lang === 'ar' ? 'الاسم (اختياري)' : 'Name (optional)'}
                  value={guestDisplayName}
                  onChange={(e) => setGuestDisplayName(e.target.value)}
                  className="h-9 border border-brand-border bg-brand-canvas px-2.5 text-xs"
                />
                <input
                  placeholder={lang === 'ar' ? 'الهاتف (اختياري)' : 'Phone (optional)'}
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  className="h-9 border border-brand-border bg-brand-canvas px-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder={lang === 'ar' ? 'مرجع المنتج (اختياري)' : 'Product ref (optional)'}
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="h-9 border border-brand-border bg-brand-canvas px-2.5 text-xs"
                />
                <input
                  placeholder={lang === 'ar' ? 'رقم الطلب (اختياري)' : 'Order ref (optional)'}
                  value={orderReference}
                  onChange={(e) => setOrderReference(e.target.value)}
                  className="h-9 border border-brand-border bg-brand-canvas px-2.5 text-xs"
                />
              </div>

              <textarea
                rows={3}
                required
                maxLength={1000}
                placeholder={lang === 'ar' ? 'اكتبي رسالتك هنا...' : 'Write your message here...'}
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
                className="w-full border border-brand-border bg-brand-canvas p-2.5 text-xs"
              />

              <div className="space-y-1">
                <span className="flex items-center gap-1 text-[10px] text-brand-taupe">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-gold-accessible" />
                  {lang === 'ar' ? 'التحقق الأمني' : 'Human Verification'}
                </span>
                <TurnstileWidget
                  action="support_start"
                  lang={lang}
                  resetSignal={turnstileReset}
                  onToken={handleTurnstileToken}
                />
              </div>

              <Button type="submit" variant="primary" fullWidth disabled={loading || !visitorUid}>
                {loading
                  ? lang === 'ar'
                    ? 'جاري البدء...'
                    : 'Starting...'
                  : lang === 'ar'
                    ? 'بدء المحادثة'
                    : 'Start Conversation'}
              </Button>
            </form>
          ) : (
            /* Active Real-Time Chat */
            <>
              <div className="flex items-center justify-between border-b border-brand-border bg-brand-surface px-4 py-2 text-[11px]">
                <span className="text-brand-taupe">
                  {lang === 'ar' ? 'الحالة:' : 'Status:'}{' '}
                  <strong className="text-brand-brown">{conversation.status}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setConversation(null)}
                  className="text-brand-gold-accessible underline"
                >
                  {lang === 'ar' ? 'محادثة جديدة' : 'New chat'}
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
                {messages.map((m) => {
                  const isGuest = m.senderRole === 'guest';
                  return (
                    <div key={m.id} className={`flex flex-col ${isGuest ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[82%] rounded-[4px] px-3 py-2 leading-relaxed ${
                          isGuest
                            ? 'bg-brand-brown text-brand-canvas'
                            : 'border border-brand-border bg-brand-surface text-brand-brown'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      </div>
                      <span className="mt-1 text-[10px] text-brand-taupe">
                        {new Date(m.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {isGuest && conversation.unreadForAdmin === 0 ? ' ✓' : ''}
                      </span>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {error && (
                <div className="border-t border-brand-error bg-brand-error/10 px-3 py-1.5 text-[11px] text-brand-error">
                  {error}
                </div>
              )}

              {requiresTurnstile && (
                <div className="border-t border-brand-border bg-brand-surface p-2">
                  <TurnstileWidget
                    action="support_message"
                    lang={lang}
                    resetSignal={turnstileReset}
                    onToken={handleTurnstileToken}
                  />
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex items-center gap-2 border-t border-brand-border bg-brand-canvas p-3">
                <input
                  type="text"
                  maxLength={1000}
                  disabled={conversation.status === 'closed' || loading}
                  placeholder={
                    conversation.status === 'closed'
                      ? lang === 'ar'
                        ? 'المحادثة مغلقة'
                        : 'Conversation closed'
                      : lang === 'ar'
                        ? 'اكتبي رسالتك...'
                        : 'Type a message...'
                  }
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="h-10 flex-1 border border-brand-border bg-brand-surface/50 px-3 text-xs"
                />
                <button
                  type="submit"
                  disabled={conversation.status === 'closed' || loading || !replyText.trim()}
                  aria-label={lang === 'ar' ? 'إرسال' : 'Send'}
                  className="inline-flex h-10 w-10 items-center justify-center bg-brand-brown text-brand-canvas disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </section>
      )}
    </div>
  );
}
