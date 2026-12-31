import React, { useEffect, useState } from 'react';
import { Ban, CheckCircle2, Lock, Search, Send, UserCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  addInternalNote,
  assignConversation,
  blockConversationVisitor,
  DEFAULT_SUPPORT_SETTINGS,
  markConversationRead,
  saveSupportSettings,
  sendSupportMessage,
  setAdminAvailability,
  subscribeAdminInbox,
  subscribeConversationMessages,
  subscribeInternalNotes,
  subscribeSupportSettings,
  updateConversationStatus,
} from '@/services/supportService';
import type {
  SupportConversation,
  SupportConversationStatus,
  SupportInternalNote,
  SupportMessage,
  SupportSettings,
} from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminSupportPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<'all' | 'new' | 'unread' | 'open' | 'resolved'>('all');
  const [pageLimit, setPageLimit] = useState(25);
  const [search, setSearch] = useState('');
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const [selected, setSelected] = useState<SupportConversation | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [notes, setNotes] = useState<SupportInternalNote[]>([]);
  const [reply, setReply] = useState('');
  const [noteText, setNoteText] = useState('');
  const [settings, setSettings] = useState<SupportSettings>(DEFAULT_SUPPORT_SETTINGS);
  const [isOnline, setIsOnline] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const unsubSettings = subscribeSupportSettings(setSettings);
    return () => unsubSettings();
  }, []);

  useEffect(() => {
    if (!isOnline) return;
    const interval = window.setInterval(() => {
      void setAdminAvailability(true).catch(() => {});
    }, 120_000);
    return () => {
      window.clearInterval(interval);
    };
  }, [isOnline]);

  useEffect(() => {
    const unsub = subscribeAdminInbox(
      filter,
      pageLimit,
      (list) => setConversations(list),
      (err) => setFeedback(err.message)
    );
    return () => unsub();
  }, [filter, pageLimit]);

  useEffect(() => {
    if (!selected?.id) {
      setMessages([]);
      setNotes([]);
      return;
    }
    const unsubMsgs = subscribeConversationMessages(selected.id, 80, setMessages);
    const unsubNotes = subscribeInternalNotes(selected.id, setNotes);
    if (selected.unreadForAdmin > 0) {
      void markConversationRead(selected.id).catch(() => {});
    }
    return () => {
      unsubMsgs();
      unsubNotes();
    };
  }, [selected?.id, selected?.unreadForAdmin]);

  const handleToggleOnline = async () => {
    const next = !isOnline;
    try {
      await setAdminAvailability(next);
      setIsOnline(next);
      setFeedback(next ? 'أنت متاح الآن لاستقبال المحادثات.' : 'تم تحويل حالتك إلى غير متصل.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذر تحديث التوفر.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveSupportSettings({
        welcomeMessage: settings.welcomeMessage,
        scheduleText: settings.scheduleText,
      });
      setFeedback('تم حفظ رسالة الترحيب وجدول الدعم.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذر الحفظ.');
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    try {
      await sendSupportMessage({
        conversationId: selected.id,
        text: reply.trim(),
        clientMessageId: `adm-${Date.now()}`,
      });
      setReply('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذر إرسال الرد.');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    try {
      await addInternalNote(selected.id, noteText.trim());
      setNoteText('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذر حفظ الملاحظة.');
    }
  };

  const handleStatusChange = async (status: SupportConversationStatus) => {
    if (!selected) return;
    await updateConversationStatus(selected.id, status);
    setSelected({ ...selected, status });
  };

  const q = search.trim().toLowerCase();
  const visible = conversations.filter((c) => {
    if (!q) return true;
    const hay = `${c.guestDisplayName} ${c.guestPhone || ''} ${c.orderReference || ''} ${c.lastMessagePreview}`.toLowerCase();
    return hay.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-brand-brown">الدعم المباشر (Live Support)</h1>
          <p className="text-xs text-brand-taupe">
            المتصلون حاليًا من الإدارة: {settings.onlineAdminCount}
          </p>
        </div>

        <Button
          variant={isOnline ? 'primary' : 'secondary'}
          onClick={handleToggleOnline}
        >
          <span className={`h-2.5 w-2.5 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-brand-taupe'}`} />
          {isOnline ? 'متاح الآن (اضغط للإيقاف)' : 'غير متصل (اضغط للتفعيل)'}
        </Button>
      </div>

      {feedback && <p className="text-xs text-brand-gold-accessible">{feedback}</p>}

      {/* Inbox + View */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Inbox Sidebar */}
        <div className="space-y-3 border border-brand-border bg-brand-canvas p-4 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
            <input
              type="search"
              placeholder="بحث بالاسم أو الطلب..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full border border-brand-border bg-brand-surface/40 pe-3 ps-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {(['all', 'new', 'unread', 'open', 'resolved'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`border px-2.5 py-1 ${
                  filter === tab
                    ? 'border-brand-brown bg-brand-brown text-brand-canvas'
                    : 'border-brand-border bg-brand-surface text-brand-brown'
                }`}
              >
                {tab === 'all'
                  ? 'الكل'
                  : tab === 'new'
                    ? 'جديد'
                    : tab === 'unread'
                      ? 'غير مقروء'
                      : tab === 'open'
                        ? 'مفتوح'
                        : 'محلول'}
              </button>
            ))}
          </div>

          <div className="max-h-[460px] divide-y divide-brand-border overflow-y-auto">
            {visible.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setSelected(conv)}
                className={`w-full p-3 text-start transition-colors hover:bg-brand-surface/70 ${
                  selected?.id === conv.id ? 'bg-brand-surface' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-brand-brown">{conv.guestDisplayName}</span>
                  {conv.unreadForAdmin > 0 && (
                    <span className="rounded-full bg-brand-gold px-2 py-0.5 text-[10px] font-bold text-brand-brown">
                      {conv.unreadForAdmin}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-xs text-brand-taupe">{conv.lastMessagePreview}</p>
                <p className="mt-1 text-[10px] text-brand-gold-accessible">
                  {conv.category} • {conv.status}
                </p>
              </button>
            ))}
            {visible.length === 0 && (
              <p className="py-8 text-center text-xs text-brand-taupe">لا توجد محادثات.</p>
            )}
          </div>

          {conversations.length >= pageLimit && (
            <Button variant="secondary" fullWidth className="text-xs" onClick={() => setPageLimit((n) => n + 25)}>
              تحميل المزيد
            </Button>
          )}
        </div>

        {/* Conversation View & Actions */}
        <div className="flex flex-col border border-brand-border bg-brand-surface/40 p-5 lg:col-span-8">
          {!selected ? (
            <div className="flex flex-1 items-center justify-center py-20 text-sm text-brand-taupe">
              اختر محادثة من القائمة للرد وإدارة الحالة.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-brand-border pb-3">
                <div className="text-xs">
                  <h2 className="text-base font-semibold text-brand-brown">{selected.guestDisplayName}</h2>
                  <p className="text-brand-taupe">
                    {selected.category} {selected.guestPhone ? `• ${selected.guestPhone}` : ''}
                    {selected.productId ? ` • منتج: ${selected.productId}` : ''}
                    {selected.orderReference ? ` • طلب: ${selected.orderReference}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => void assignConversation(selected.id, user?.uid || null)}
                    className="inline-flex items-center gap-1 border border-brand-border bg-brand-canvas px-2.5 py-1.5"
                  >
                    <UserCheck className="h-3.5 w-3.5" /> تعيين لي
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange('waiting')}
                    className="border border-brand-border bg-brand-canvas px-2.5 py-1.5"
                  >
                    بانتظار العميل
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange('resolved')}
                    className="inline-flex items-center gap-1 border border-brand-success/40 bg-brand-canvas px-2.5 py-1.5 text-brand-success"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> تم الحل
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(selected.status === 'closed' ? 'open' : 'closed')}
                    className="border border-brand-border bg-brand-canvas px-2.5 py-1.5"
                  >
                    {selected.status === 'closed' ? 'إعادة فتح' : 'إغلاق'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void blockConversationVisitor(selected.id, true, 'Admin action')}
                    className="inline-flex items-center gap-1 border border-brand-error/40 bg-brand-canvas px-2.5 py-1.5 text-brand-error"
                  >
                    <Ban className="h-3.5 w-3.5" /> حظر الزائر
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="h-72 space-y-2.5 overflow-y-auto border border-brand-border bg-brand-canvas p-4 text-xs">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.senderRole === 'admin' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-[4px] px-3 py-2 ${
                        m.senderRole === 'admin'
                          ? 'bg-brand-brown text-brand-canvas'
                          : 'border border-brand-border bg-brand-surface text-brand-brown'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </div>
                    <span className="mt-0.5 text-[10px] text-brand-taupe">
                      {new Date(m.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>

              {/* Admin Reply */}
              <form onSubmit={handleSendReply} className="flex gap-2">
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="اكتب ردك للزائر..."
                  className="h-10 flex-1 border border-brand-border bg-brand-canvas px-3 text-sm"
                />
                <Button type="submit" variant="primary" disabled={!reply.trim()}>
                  <Send className="h-4 w-4" /> إرسال
                </Button>
              </form>

              {/* Private Internal Notes */}
              <div className="border-t border-brand-border pt-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-brand-brown">
                  <Lock className="h-3.5 w-3.5 text-brand-gold-accessible" /> ملاحظات داخلية خاصة (لا تظهر للزائر)
                </h3>
                <form onSubmit={handleAddNote} className="mb-2 flex gap-2">
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="أضف ملاحظة لفريق الإدارة..."
                    className="h-9 flex-1 border border-brand-border bg-brand-canvas px-3 text-xs"
                  />
                  <Button type="submit" variant="secondary" className="text-xs">حفظ</Button>
                </form>
                <ul className="space-y-1 text-xs text-brand-taupe">
                  {notes.map((n) => (
                    <li key={n.id} className="border border-brand-border bg-brand-canvas px-3 py-1.5">
                      {n.text} — <span className="text-[10px]">{n.authorEmail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Support Welcome Message & Schedule Settings */}
      <form onSubmit={handleSaveSettings} className="space-y-3 border border-brand-border bg-brand-surface p-5">
        <h2 className="text-base font-semibold text-brand-brown">إعدادات رسالة الترحيب وجدول الدعم</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            value={settings.welcomeMessage.ar}
            onChange={(e) =>
              setSettings({ ...settings, welcomeMessage: { ...settings.welcomeMessage, ar: e.target.value } })
            }
            placeholder="رسالة الترحيب (عربي)"
            className="h-10 border border-brand-border bg-brand-canvas px-3 text-xs"
          />
          <input
            value={settings.welcomeMessage.en}
            onChange={(e) =>
              setSettings({ ...settings, welcomeMessage: { ...settings.welcomeMessage, en: e.target.value } })
            }
            placeholder="Welcome Message (EN)"
            className="h-10 border border-brand-border bg-brand-canvas px-3 text-xs"
          />
          <input
            value={settings.scheduleText.ar}
            onChange={(e) =>
              setSettings({ ...settings, scheduleText: { ...settings.scheduleText, ar: e.target.value } })
            }
            placeholder="ساعات الدعم (عربي)"
            className="h-10 border border-brand-border bg-brand-canvas px-3 text-xs"
          />
          <input
            value={settings.scheduleText.en}
            onChange={(e) =>
              setSettings({ ...settings, scheduleText: { ...settings.scheduleText, en: e.target.value } })
            }
            placeholder="Support Schedule (EN)"
            className="h-10 border border-brand-border bg-brand-canvas px-3 text-xs"
          />
        </div>
        <Button type="submit" variant="secondary" className="text-xs">حفظ إعدادات الدعم</Button>
      </form>
    </div>
  );
}
