import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useBag } from '@/contexts/BagContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/Button';

export function BagDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    subtotal,
    hasUnpricedItems,
  } = useBag();
  const { lang, t } = useLanguage();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div
        className="fixed inset-0 bg-brand-brown/45 backdrop-blur-xs"
        onClick={closeDrawer}
      />
      <aside
        aria-label={t.nav.bag}
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-brand-canvas shadow-editorial"
      >
        <div className="flex items-center justify-between border-b border-brand-border px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-brand-gold-accessible" />
            <h2 className="text-base font-semibold text-brand-brown">{t.nav.bag}</h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-brand-brown"
            aria-label={lang === 'ar' ? 'إغلاق الحقيبة' : 'Close bag'}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-brand-taupe/50" />
              <p className="mt-3 text-sm font-medium text-brand-brown">
                {lang === 'ar' ? 'حقيبة الطلب فارغة حاليًا' : 'Your order bag is empty'}
              </p>
              <Link
                to="/collections"
                onClick={closeDrawer}
                className="mt-4 text-xs font-medium text-brand-gold-accessible underline"
              >
                {t.hero.exploreCta}
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="flex gap-4 border-b border-brand-border pb-4"
                >
                  <img
                    src={item.image}
                    alt={item.name[lang]}
                    className="h-20 w-16 shrink-0 rounded-[2px] bg-brand-surface object-contain p-1"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-brand-gold-accessible">
                          {item.packagingBrand}
                        </p>
                        <h3 className="text-sm font-medium text-brand-brown">
                          {item.name[lang]}
                        </h3>
                        <p className="text-xs text-brand-taupe">
                          {item.unitPrice !== null
                            ? `${item.unitPrice} ${item.currency}`
                            : t.common.priceMissing}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="p-1 text-brand-taupe hover:text-brand-error"
                        aria-label={lang === 'ar' ? 'حذف' : 'Remove'}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="inline-flex h-8 w-8 items-center justify-center border border-brand-border text-brand-brown"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[24px] text-center text-xs font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="inline-flex h-8 w-8 items-center justify-center border border-brand-border text-brand-brown"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-3 border-t border-brand-border bg-brand-surface/70 px-6 py-5">
            <div className="flex items-center justify-between text-sm font-semibold text-brand-brown">
              <span>{lang === 'ar' ? 'الإجمالي التقديري' : 'Estimated Subtotal'}</span>
              <span>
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
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link to="/bag" onClick={closeDrawer}>
                <Button variant="secondary" fullWidth className="text-xs">
                  {lang === 'ar' ? 'عرض الحقيبة' : 'View Bag'}
                </Button>
              </Link>
              <Link to="/checkout" onClick={closeDrawer}>
                <Button variant="primary" fullWidth className="text-xs">
                  {lang === 'ar' ? 'إتمام الطلب' : 'Checkout'}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
