import { Link } from 'react-router-dom';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import type { Product } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { useBag } from '@/contexts/BagContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { buildProductInquiryMessage, buildWhatsAppUrl } from '@/services/whatsappService';
import { AvailabilityBadge } from './Badge';
import { Button } from './Button';

export function ProductCard({ product }: { product: Product }) {
  const { lang, t } = useLanguage();
  const { addItem } = useBag();
  const { settings } = useSiteSettings();

  const image = product.images[0];
  const isOutOfStock = product.availability === 'out_of_stock';
  const productUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/products/${product.slug}`
      : `/products/${product.slug}`;

  const inquiryHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildProductInquiryMessage(product, lang, productUrl)
  );

  return (
    <article className="group flex flex-col border border-brand-border bg-brand-canvas transition-shadow duration-300 hover:shadow-subtle">
      <Link
        to={`/products/${product.slug}`}
        className="relative aspect-[3/4] overflow-hidden bg-brand-surface p-1.5"
      >
        <picture>
          {image?.cardWebp && <source srcSet={image.cardWebp} type="image/webp" />}
          <img
            src={image?.fallbackJpg || image?.cardWebp}
            alt={image?.alt[lang] || product.name[lang]}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-500 ease-luxury group-hover:scale-[1.03]"
          />
        </picture>
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <AvailabilityBadge status={product.availability} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-brand-gold-accessible">
            <span>{product.packagingBrand}</span>
            {product.sizeText && <span>{product.sizeText}</span>}
          </div>
          <Link to={`/products/${product.slug}`}>
            <h3 className="line-clamp-2 text-base font-semibold text-brand-brown transition-colors hover:text-brand-gold-accessible">
              {product.name[lang]}
            </h3>
          </Link>
          <p className="line-clamp-2 text-xs leading-relaxed text-brand-taupe">
            {product.shortDescription[lang]}
          </p>
        </div>

        <div className="space-y-3 pt-1">
          <div className="text-sm font-semibold text-brand-brown">
            {product.price !== null ? (
              <span>
                {product.price} {product.currency || t.common.currency}
              </span>
            ) : (
              <span className="text-xs font-normal text-brand-taupe">
                {t.common.priceMissing}
              </span>
            )}
          </div>

          {isOutOfStock ? (
            <a
              href={inquiryHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border border-brand-gold-accessible bg-brand-surface px-4 py-2 text-xs font-medium text-brand-brown transition-colors hover:bg-brand-blush/60"
            >
              <MessageCircle className="h-4 w-4" />
              {t.common.whatsappInquiry}
            </a>
          ) : (
            <Button
              variant="primary"
              fullWidth
              onClick={() => addItem(product, 1)}
              className="text-xs"
            >
              <ShoppingBag className="h-4 w-4" />
              {t.common.addToOrder}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
