import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { fetchActivePromotions, fetchBundles } from '@/services/catalogService';
import { buildWhatsAppUrl } from '@/services/whatsappService';
import type { Bundle, Promotion } from '@/types';
import { AvailabilityBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function OffersBundlesPage() {
  const { lang, t } = useLanguage();
  const { settings } = useSiteSettings();
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  useEffect(() => {
    void Promise.all([fetchBundles(), fetchActivePromotions()]).then(([b, p]) => {
      setBundles(b);
      setPromotions(p);
    });
  }, []);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-12">
      <header className="mb-10 border-b border-brand-border pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
          {lang === 'ar' ? 'الباقات والروتينات' : 'CURATED ROUTINES'}
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-brand-brown sm:text-4xl">
          {t.nav.offers}
        </h1>
      </header>

      {promotions.length > 0 && (
        <div className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          {promotions.map((promo) => (
            <div key={promo.id} className="border border-brand-gold bg-brand-surface p-6">
              <h2 className="text-lg font-semibold text-brand-brown">{promo.title[lang]}</h2>
              <p className="mt-1 text-sm text-brand-taupe">{promo.description[lang]}</p>
              {promo.code && (
                <p className="mt-3 inline-block border border-brand-border bg-brand-canvas px-3 py-1 font-mono text-xs">
                  {promo.code}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {bundles.map((bundle) => {
          const primaryProductId = bundle.productIds[0];
          const bundleInquiry =
            lang === 'ar'
              ? `مرحبًا فريق MR PROTEIN، أرغب في الاستفسار عن الباقة: ${bundle.name.ar}`
              : `Hello MR PROTEIN team, I would like to inquire about bundle: ${bundle.name.en}`;

          return (
            <article
              key={bundle.id}
              className="flex flex-col overflow-hidden border border-brand-border bg-brand-surface/50"
            >
              <div className="aspect-[4/3] overflow-hidden bg-brand-surface p-2">
                <img
                  src={bundle.image}
                  alt={bundle.name[lang]}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                <div className="space-y-2">
                  <AvailabilityBadge status={bundle.availability} />
                  <h2 className="text-xl font-semibold text-brand-brown">{bundle.name[lang]}</h2>
                  <p className="text-sm text-brand-taupe">{bundle.description[lang]}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-border pt-4">
                  <span className="text-sm font-semibold text-brand-brown">
                    {bundle.price !== null
                      ? `${bundle.price} ${bundle.currency}`
                      : t.common.priceMissing}
                  </span>
                  <div className="flex gap-2">
                    {primaryProductId && (
                      <Link to={`/products/${primaryProductId}`}>
                        <Button variant="secondary" className="text-xs">
                          {t.common.viewDetails}
                        </Button>
                      </Link>
                    )}
                    <a
                      href={buildWhatsAppUrl(settings.whatsappNumber, bundleInquiry)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="whatsapp" className="text-xs">
                        <MessageCircle className="h-4 w-4" />
                        {t.common.whatsappInquiry}
                      </Button>
                    </a>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
