import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useBag } from '@/contexts/BagContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export function BagPage() {
  const { items, updateQuantity, removeItem, subtotal, hasUnpricedItems } = useBag();
  const { lang, t } = useLanguage();

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-12">
      <h1 className="font-editorial mb-8 text-3xl font-semibold text-brand-brown">
        {t.nav.bag}
      </h1>

      {items.length === 0 ? (
        <EmptyState
          title={lang === 'ar' ? 'حقيبة الطلب فارغة' : 'Your Order Bag is Empty'}
          description={
            lang === 'ar'
              ? 'أضيفي منتجات العناية بالشعر المناسبة لكِ ثم انتقلي لتسجيل الطلب.'
              : 'Add your selected haircare products before proceeding to order checkout.'
          }
          action={
            <Link to="/collections">
              <Button variant="primary">{t.hero.exploreCta}</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item.productId}
                className="flex flex-col gap-4 border border-brand-border bg-brand-canvas p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.name[lang]}
                    className="h-24 w-20 shrink-0 bg-brand-surface object-contain p-1"
                  />
                  <div>
                    <p className="text-xs text-brand-gold-accessible">{item.packagingBrand}</p>
                    <Link
                      to={`/products/${item.slug}`}
                      className="text-base font-semibold text-brand-brown hover:underline"
                    >
                      {item.name[lang]}
                    </Link>
                    <p className="text-xs text-brand-taupe">
                      {t.common.sku}: {item.sku}
                    </p>
                    <p className="mt-1 text-sm font-medium text-brand-brown">
                      {item.unitPrice !== null
                        ? `${item.unitPrice} ${item.currency}`
                        : t.common.priceMissing}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center border border-brand-border">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="inline-flex h-10 w-10 items-center justify-center"
                      aria-label="Decrease"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[32px] text-center text-sm">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="inline-flex h-10 w-10 items-center justify-center"
                      aria-label="Increase"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-brand-taupe hover:text-brand-error"
                    aria-label="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="h-fit space-y-4 border border-brand-border bg-brand-surface p-6 lg:col-span-4">
            <h2 className="text-lg font-semibold text-brand-brown">
              {lang === 'ar' ? 'ملخص الطلب' : 'Order Summary'}
            </h2>
            <div className="flex justify-between text-sm">
              <span className="text-brand-taupe">
                {lang === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}
              </span>
              <span className="font-semibold text-brand-brown">
                {subtotal !== null && !hasUnpricedItems
                  ? `${subtotal} ${items[0]?.currency || t.common.currency}`
                  : lang === 'ar'
                    ? 'يُؤكد عبر واتساب'
                    : 'Confirmed via WhatsApp'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-brand-taupe">
              {t.common.noOnlinePayment}
            </p>
            <Link to="/checkout" className="block pt-2">
              <Button variant="primary" fullWidth>
                {lang === 'ar' ? 'المتابعة لتسجيل الطلب' : 'Proceed to Order Checkout'}
              </Button>
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
