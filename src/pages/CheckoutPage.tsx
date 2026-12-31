import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, MessageCircle } from 'lucide-react';
import { useBag } from '@/contexts/BagContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { checkoutSchema } from '@/lib/validation';
import { submitOrder } from '@/services/orderService';
import { buildOrderHandoffMessage, buildWhatsAppUrl } from '@/services/whatsappService';
import type { OrderRecord } from '@/types';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export function CheckoutPage() {
  const { items, subtotal, hasUnpricedItems, clearBag } = useBag();
  const { lang, t } = useLanguage();
  const { settings } = useSiteSettings();

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    whatsappPhone: '',
    governorate: settings.governorates[0] || '',
    city: '',
    fullAddress: '',
    deliveryNotes: '',
    orderNotes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  if (createdOrder) {
    const waMessage = buildOrderHandoffMessage(createdOrder, lang);
    const waUrl = buildWhatsAppUrl(settings.whatsappNumber, waMessage);

    const copyMessage = async () => {
      await navigator.clipboard.writeText(waMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    };

    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-8">
        <div className="space-y-6 border border-brand-gold/50 bg-brand-surface p-6 text-center sm:p-10">
          <CheckCircle2 className="mx-auto h-12 w-12 text-brand-success" />
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-widest text-brand-gold-accessible">
              {lang === 'ar' ? 'تم تسجيل طلبك بنجاح' : 'ORDER REQUEST RECORDED'}
            </p>
            <h1 className="font-editorial text-2xl font-semibold text-brand-brown sm:text-3xl">
              {lang === 'ar' ? 'رقم الطلب المرجعي:' : 'Order Reference:'}{' '}
              <span className="font-mono">{createdOrder.orderRef}</span>
            </h1>
            <p className="text-sm leading-relaxed text-brand-taupe">
              {lang === 'ar'
                ? 'طلبك محفوظ الآن بحالة "بانتظار التأكيد عبر واتساب". اضغط على الزر أدناه لفتح محادثة WhatsApp Business، ثم اضغط إرسال داخل التطبيق لتأكيد الطلب مع الإدارة.'
                : 'Your order is saved as Pending WhatsApp Confirmation. Click below to open WhatsApp Business with your prepared order details, then press Send inside WhatsApp to confirm with our team.'}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <a href={waUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="primary" fullWidth>
                <MessageCircle className="h-4 w-4" />
                {lang === 'ar' ? 'فتح WhatsApp Business لتأكيد الطلب' : 'Open WhatsApp Business'}
              </Button>
            </a>
            <Button variant="secondary" onClick={copyMessage}>
              <Copy className="h-4 w-4" />
              {copied
                ? lang === 'ar'
                  ? 'تم نسخ نص الطلب'
                  : 'Copied!'
                : lang === 'ar'
                  ? 'نسخ نص الطلب'
                  : 'Copy Order Message'}
            </Button>
          </div>

          <div className="border-t border-brand-border pt-4 text-xs text-brand-taupe">
            <Link to="/track-order" className="font-medium text-brand-gold-accessible underline">
              {t.nav.trackOrder}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          title={lang === 'ar' ? 'لا توجد منتجات في الحقيبة' : 'No items in your bag'}
          description={
            lang === 'ar'
              ? 'أضيفي منتجات أولاً قبل إتمام الطلب.'
              : 'Please add products before submitting an order request.'
          }
          action={
            <Link to="/collections">
              <Button variant="primary">{t.hero.exploreCta}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || '');
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const order = await submitOrder(parsed.data, items, idempotencyKey);
      setCreatedOrder(order);
      clearBag();
      const waMessage = buildOrderHandoffMessage(order, lang);
      const waUrl = buildWhatsAppUrl(settings.whatsappNumber, waMessage);
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
    } finally {
      setSubmitting(false);
    }
  };

  const deliveryCost = settings.deliveryFee;
  const estimatedTotal =
    subtotal !== null && !hasUnpricedItems
      ? subtotal + (deliveryCost ?? 0)
      : null;

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-12">
      <header className="mb-8 border-b border-brand-border pb-6">
        <h1 className="font-editorial text-3xl font-semibold text-brand-brown">
          {lang === 'ar' ? 'تسجيل الطلب' : 'Order Checkout'}
        </h1>
        <p className="mt-2 text-sm text-brand-taupe">{t.common.noOnlinePayment}</p>
      </header>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-5 lg:col-span-7" noValidate>
          {serverError && (
            <div className="border border-brand-error bg-brand-error/10 p-4 text-sm text-brand-error">
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-brown">
                {lang === 'ar' ? 'الاسم الكامل *' : 'Full Name *'}
              </label>
              <input
                type="text"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="h-12 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
              />
              {errors.customerName && (
                <p className="mt-1 text-xs text-brand-error">{errors.customerName}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-brown">
                {lang === 'ar' ? 'رقم الهاتف *' : 'Phone Number *'}
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="h-12 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
              />
              {errors.phone && <p className="mt-1 text-xs text-brand-error">{errors.phone}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-brown">
                {lang === 'ar' ? 'رقم واتساب (إن اختلف)' : 'WhatsApp (if different)'}
              </label>
              <input
                type="tel"
                value={form.whatsappPhone}
                onChange={(e) => setForm({ ...form, whatsappPhone: e.target.value })}
                className="h-12 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-brown">
                {lang === 'ar' ? 'المحافظة *' : 'Governorate *'}
              </label>
              <select
                value={form.governorate}
                onChange={(e) => setForm({ ...form, governorate: e.target.value })}
                className="h-12 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
              >
                {settings.governorates.map((gov) => (
                  <option key={gov} value={gov}>
                    {gov}
                  </option>
                ))}
              </select>
              {errors.governorate && (
                <p className="mt-1 text-xs text-brand-error">{errors.governorate}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-brown">
                {lang === 'ar' ? 'المدينة / المنطقة *' : 'City *'}
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="h-12 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
              />
              {errors.city && <p className="mt-1 text-xs text-brand-error">{errors.city}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-brand-brown">
              {lang === 'ar' ? 'العنوان التفصيلي *' : 'Full Address *'}
            </label>
            <textarea
              rows={2}
              value={form.fullAddress}
              onChange={(e) => setForm({ ...form, fullAddress: e.target.value })}
              className="w-full rounded-[2px] border border-brand-border bg-brand-canvas p-3 text-sm"
            />
            {errors.fullAddress && (
              <p className="mt-1 text-xs text-brand-error">{errors.fullAddress}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-brown">
                {lang === 'ar' ? 'ملاحظات التوصيل' : 'Delivery Notes'}
              </label>
              <input
                type="text"
                value={form.deliveryNotes}
                onChange={(e) => setForm({ ...form, deliveryNotes: e.target.value })}
                className="h-12 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-brown">
                {lang === 'ar' ? 'ملاحظات الطلب' : 'Order Notes'}
              </label>
              <input
                type="text"
                value={form.orderNotes}
                onChange={(e) => setForm({ ...form, orderNotes: e.target.value })}
                className="h-12 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" fullWidth disabled={submitting}>
            {submitting
              ? lang === 'ar'
                ? 'جاري تسجيل الطلب...'
                : 'Submitting Order Request...'
              : lang === 'ar'
                ? 'تأكيد تسجيل الطلب والمتابعة إلى WhatsApp'
                : 'Submit Order Request & Continue to WhatsApp'}
          </Button>
        </form>

        {/* Order Summary */}
        <aside className="h-fit space-y-4 border border-brand-border bg-brand-surface p-6 lg:col-span-5">
          <h2 className="text-lg font-semibold text-brand-brown">
            {lang === 'ar' ? 'المنتجات المختارة' : 'Selected Products'}
          </h2>
          <ul className="divide-y divide-brand-border text-sm">
            {items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-3 py-3">
                <div>
                  <p className="font-medium text-brand-brown">{item.name[lang]}</p>
                  <p className="text-xs text-brand-taupe">
                    {item.sku} × {item.quantity}
                  </p>
                </div>
                <span className="shrink-0 font-medium">
                  {item.unitPrice !== null
                    ? `${item.unitPrice * item.quantity} ${item.currency}`
                    : t.common.priceMissing}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-2 border-t border-brand-border pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-brand-taupe">
                {lang === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}
              </span>
              <span>
                {subtotal !== null && !hasUnpricedItems
                  ? `${subtotal} ${settings.currency}`
                  : lang === 'ar'
                    ? 'يُؤكد عبر واتساب'
                    : 'Confirmed via WhatsApp'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-brand-taupe">
                {lang === 'ar' ? 'التوصيل' : 'Delivery'}
              </span>
              <span>
                {deliveryCost !== null
                  ? `${deliveryCost} ${settings.currency}`
                  : lang === 'ar'
                    ? 'يُحدد حسب المحافظة'
                    : 'Confirmed by city'}
              </span>
            </div>
            <div className="flex justify-between border-t border-brand-border pt-2 text-base font-semibold">
              <span>{lang === 'ar' ? 'الإجمالي التقديري' : 'Estimated Total'}</span>
              <span>
                {estimatedTotal !== null
                  ? `${estimatedTotal} ${settings.currency}`
                  : lang === 'ar'
                    ? 'يُؤكد عبر واتساب'
                    : 'To be confirmed'}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
