import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronDown, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useBag } from '@/contexts/BagContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { fetchProductBySlug, fetchProducts } from '@/services/catalogService';
import { buildProductInquiryMessage, buildWhatsAppUrl } from '@/services/whatsappService';
import type { Product } from '@/types';
import { AvailabilityBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProductCard } from '@/components/ui/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const { addItem } = useBag();
  const { settings } = useSiteSettings();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [openSection, setOpenSection] = useState<'benefits' | 'ingredients' | 'usage'>('benefits');

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setActiveImageIdx(0);
    setQuantity(1);
    void Promise.all([fetchProductBySlug(slug), fetchProducts()]).then(([item, all]) => {
      setProduct(item);
      if (item) {
        setRelated(
          all
            .filter((p) => p.id !== item.id && p.categoryId === item.categoryId)
            .slice(0, 4)
        );
      }
      setLoading(false);
    });
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-20 text-center text-sm text-brand-taupe">
        {t.common.loading}
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-20">
        <EmptyState
          title={lang === 'ar' ? 'المنتج غير موجود' : 'Product Not Found'}
          description={
            lang === 'ar'
              ? 'قد يكون تم نقل هذا المنتج أو إخفاؤه.'
              : 'This product may have been moved or unpublished.'
          }
          action={
            <Link to="/collections">
              <Button variant="secondary">{t.hero.exploreCta}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const currentImage = product.images[activeImageIdx] || product.images[0];
  const isOutOfStock = product.availability === 'out_of_stock';
  const productUrl =
    typeof window !== 'undefined' ? window.location.href : `/products/${product.slug}`;
  const inquiryHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildProductInquiryMessage(product, lang, productUrl)
  );

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-8 lg:px-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-brand-taupe">
        <Link to="/" className="hover:text-brand-brown">
          {t.nav.home}
        </Link>
        <span>/</span>
        <Link to="/collections" className="hover:text-brand-brown">
          {t.nav.collections}
        </Link>
        <span>/</span>
        <span className="text-brand-brown">{product.name[lang]}</span>
      </nav>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="space-y-4 lg:col-span-7">
          <div className="aspect-[3/4] overflow-hidden border border-brand-border bg-brand-surface p-2">
            <picture>
              {currentImage?.mainWebp && <source srcSet={currentImage.mainWebp} type="image/webp" />}
              <img
                src={currentImage?.fallbackJpg || currentImage?.mainWebp}
                alt={currentImage?.alt[lang] || product.name[lang]}
                className="h-full w-full object-contain"
              />
            </picture>
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto">
              {product.images.map((imgItem, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`h-20 w-16 shrink-0 overflow-hidden border ${
                    idx === activeImageIdx ? 'border-brand-gold-accessible' : 'border-brand-border'
                  }`}
                >
                  <img
                    src={imgItem.thumbWebp}
                    alt={imgItem.alt[lang]}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Actions */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-6 border border-brand-border bg-brand-surface/45 p-6 sm:p-8">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-brand-gold-accessible">
                  {product.packagingBrand}
                </span>
                <AvailabilityBadge status={product.availability} />
              </div>
              <h1 className="font-editorial text-2xl font-semibold text-brand-brown sm:text-3xl">
                {product.name[lang]}
              </h1>
              <p className="text-xs text-brand-taupe">
                {t.common.sku}: <span className="font-mono">{product.sku}</span>
                {product.sizeText ? ` • ${t.common.size}: ${product.sizeText}` : ''}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-brand-brown/90">
              {product.description[lang]}
            </p>

            {/* Price */}
            <div className="border-y border-brand-border py-4">
              {product.price !== null ? (
                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-semibold text-brand-brown">
                    {product.price} {product.currency || t.common.currency}
                  </span>
                  {product.compareAtPrice && product.compareAtPrice > product.price && (
                    <span className="text-sm text-brand-taupe line-through">
                      {product.compareAtPrice} {product.currency || t.common.currency}
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-sm font-medium text-brand-taupe">{t.common.priceMissing}</p>
              )}
            </div>

            {/* Missing fields transparent notice */}
            {product.missingFields.length > 0 && (
              <p className="rounded-[2px] border border-brand-border bg-brand-canvas px-3 py-2 text-xs text-brand-taupe">
                {t.common.editableMissingNote}
              </p>
            )}

            {/* Quantity & Add to Order */}
            <div className="space-y-3">
              {!isOutOfStock && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-brand-border bg-brand-canvas">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="inline-flex h-11 w-11 items-center justify-center text-brand-brown"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[36px] text-center text-sm font-medium">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      className="inline-flex h-11 w-11 items-center justify-center text-brand-brown"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => addItem(product, quantity)}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {t.common.addToOrder}
                  </Button>
                </div>
              )}

              {/* Distinct WhatsApp Inquiry CTA (Does NOT create an order) */}
              <a
                href={inquiryHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border border-brand-gold-accessible bg-brand-canvas px-5 py-2.5 text-sm font-medium text-brand-brown transition-colors hover:bg-brand-blush/50"
              >
                <MessageCircle className="h-4 w-4" />
                {t.common.whatsappInquiry}
              </a>

              <p className="text-center text-xs text-brand-taupe">{t.common.noOnlinePayment}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Accordions: Benefits, Ingredients, Usage */}
      <section className="mt-14 border-t border-brand-border pt-10">
        <div className="mx-auto max-w-3xl divide-y divide-brand-border border-y border-brand-border">
          {/* Benefits */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection('benefits')}
              className="flex w-full items-center justify-between py-4 text-start text-base font-semibold text-brand-brown"
            >
              <span>{lang === 'ar' ? 'المميزات الظاهرة والفوائد' : 'Packaging Highlights & Benefits'}</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${openSection === 'benefits' ? 'rotate-180' : ''}`} />
            </button>
            {openSection === 'benefits' && (
              <div className="pb-5 text-sm text-brand-taupe">
                {product.benefits[lang].length > 0 ? (
                  <ul className="list-disc space-y-1.5 ps-5">
                    {product.benefits[lang].map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                ) : (
                  <p>{lang === 'ar' ? 'سيتم تحديث الفوائد الموثقة من لوحة الإدارة.' : 'Benefits pending Admin entry.'}</p>
                )}
              </div>
            )}
          </div>

          {/* Ingredients */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection('ingredients')}
              className="flex w-full items-center justify-between py-4 text-start text-base font-semibold text-brand-brown"
            >
              <span>{lang === 'ar' ? 'المكونات (Ingredients)' : 'Ingredients'}</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${openSection === 'ingredients' ? 'rotate-180' : ''}`} />
            </button>
            {openSection === 'ingredients' && (
              <div className="space-y-3 pb-5 text-sm text-brand-taupe">
                {product.ingredients.keyIngredients.length > 0 && (
                  <ul className="list-disc space-y-1 ps-5">
                    {product.ingredients.keyIngredients.map((ing, i) => (
                      <li key={i}>{ing[lang]}</li>
                    ))}
                  </ul>
                )}
                {product.ingredients.fullInci ? (
                  <p className="rounded-[2px] bg-brand-surface p-3 text-xs">
                    {product.ingredients.fullInci}
                  </p>
                ) : (
                  <p className="text-xs">
                    {lang === 'ar'
                      ? 'قائمة المكونات الكاملة (INCI) غير مدخلة بعد وتُضاف عند التحقق من النشرة الداخلية.'
                      : 'Full INCI list is not yet entered and awaits verification in Admin.'}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Usage Instructions */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection('usage')}
              className="flex w-full items-center justify-between py-4 text-start text-base font-semibold text-brand-brown"
            >
              <span>{lang === 'ar' ? 'طريقة الاستخدام' : 'Usage Instructions'}</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${openSection === 'usage' ? 'rotate-180' : ''}`} />
            </button>
            {openSection === 'usage' && (
              <div className="pb-5 text-sm text-brand-taupe">
                {product.usageInstructions[lang].length > 0 ? (
                  <ol className="list-decimal space-y-1.5 ps-5">
                    {product.usageInstructions[lang].map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                ) : (
                  <p>
                    {lang === 'ar'
                      ? 'تُحدد طريقة الاستخدام التفصيلية من لوحة الإدارة أو بالاستفسار المباشر عبر WhatsApp.'
                      : 'Detailed usage steps pending Admin entry or WhatsApp consultation.'}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-brand-border pt-12">
          <h2 className="font-editorial mb-8 text-2xl font-semibold text-brand-brown">
            {lang === 'ar' ? 'منتجات مكملة في نفس الفئة' : 'Related Products'}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
