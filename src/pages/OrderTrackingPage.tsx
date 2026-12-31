import React, { useState } from 'react';
import { MessageCircle, PackageSearch } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { orderTrackingSchema } from '@/lib/validation';
import { trackOrder, type TrackOrderResponse } from '@/services/orderService';
import { buildWhatsAppUrl } from '@/services/whatsappService';
import type { OrderStatus } from '@/types';
import { Button } from '@/components/ui/Button';

const STEPS: OrderStatus[] = ['pending', 'contacted', 'confirmed', 'preparing', 'ready', 'completed'];

export function OrderTrackingPage() {
  const { lang, t } = useLanguage();
  const { settings } = useSiteSettings();
  const [orderRef, setOrderRef] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackOrderResponse | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = orderTrackingSchema.safeParse({ orderRef, phone });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'بيانات غير صحيحة');
      return;
    }

    setLoading(true);
    try {
      const data = await trackOrder(parsed.data.orderRef, parsed.data.phone);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'تعذر التحقق من الطلب');
    } finally {
      setLoading(false);
    }
  };

  const currentStepIdx = result ? STEPS.indexOf(result.status) : -1;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8">
      <header className="mb-8 text-center">
        <PackageSearch className="mx-auto h-8 w-8 text-brand-gold-accessible" />
        <h1 className="font-editorial mt-3 text-3xl font-semibold text-brand-brown">
          {t.nav.trackOrder}
        </h1>
        <p className="mt-2 text-sm text-brand-taupe">
          {lang === 'ar'
            ? 'أدخلي رقم الطلب المرجعي ورقم الهاتف المسجل للتحقق الآمن من حالة طلبك.'
            : 'Enter your Order Reference and registered phone number to securely check your order status.'}
        </p>
      </header>

      <form
        onSubmit={handleTrack}
        className="space-y-4 border border-brand-border bg-brand-surface/60 p-6"
      >
        {error && (
          <div className="border border-brand-error bg-brand-error/10 p-3 text-xs text-brand-error">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-brown">
              {lang === 'ar' ? 'رقم الطلب المرجعي' : 'Order Reference'}
            </label>
            <input
              type="text"
              placeholder="MRP-20261231-0001"
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
              className="h-12 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-brown">
              {lang === 'ar' ? 'رقم الهاتف المسجل' : 'Registered Phone'}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-12 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
        </div>
        <Button type="submit" variant="primary" fullWidth disabled={loading}>
          {loading
            ? t.common.loading
            : lang === 'ar'
              ? 'عرض حالة الطلب'
              : 'Track Order'}
        </Button>
      </form>

      {result && (
        <div className="mt-8 space-y-6 border border-brand-border bg-brand-canvas p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-4">
            <div>
              <p className="font-mono text-sm font-semibold text-brand-brown">{result.orderRef}</p>
              <p className="text-xs text-brand-taupe">
                {result.governorate} - {result.city}
              </p>
            </div>
            <span className="rounded-full border border-brand-gold-accessible/40 bg-brand-surface px-3 py-1 text-xs font-medium text-brand-brown">
              {t.orderStatus[result.status]}
            </span>
          </div>

          {result.status === 'cancelled' ? (
            <p className="text-sm text-brand-error">{t.orderStatus.cancelled}</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {STEPS.map((step, idx) => {
                const active = idx <= currentStepIdx;
                return (
                  <div
                    key={step}
                    className={`border p-3 text-xs ${
                      active
                        ? 'border-brand-gold-accessible bg-brand-surface font-semibold text-brand-brown'
                        : 'border-brand-border text-brand-taupe/70'
                    }`}
                  >
                    {idx + 1}. {t.orderStatus[step]}
                  </div>
                );
              })}
            </div>
          )}

          {result.publicNote && (
            <p className="rounded-[2px] bg-brand-surface p-3 text-xs text-brand-brown">
              {result.publicNote}
            </p>
          )}

          <div className="pt-2">
            <a
              href={buildWhatsAppUrl(
                settings.whatsappNumber,
                lang === 'ar'
                  ? `مرحبًا فريق MR PROTEIN، أستفسر عن الطلب رقم ${result.orderRef}`
                  : `Hello MR PROTEIN team, I am inquiring about order ${result.orderRef}`
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="whatsapp" className="text-xs">
                <MessageCircle className="h-4 w-4" />
                {lang === 'ar' ? 'تواصل بخصوص هذا الطلب' : 'Contact Support About This Order'}
              </Button>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
