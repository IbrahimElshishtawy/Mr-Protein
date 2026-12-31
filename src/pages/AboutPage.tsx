import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/Button';

export function AboutPage() {
  const { lang, t } = useLanguage();

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-12">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
        <div className="space-y-6">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand-gold-accessible">
            MR PROTEIN IDENTITY
          </p>
          <h1 className="font-editorial text-3xl font-semibold text-brand-brown sm:text-5xl">
            {lang === 'ar'
              ? 'وجهة متخصصة لعناية الشعر الاحترافية'
              : 'A Curated Destination for Professional Hair Care'}
          </h1>
          <p className="text-base leading-relaxed text-brand-taupe">
            {lang === 'ar'
              ? 'تأسست منصة MR PROTEIN لتقديم تجربة راقية في استكشاف وحجز منتجات العناية بالشعر، تشمل علاجات البروتين، الترميم البارد، الشامبو، السيروم، والأمبولات المركزة، مع الحفاظ التام على هوية العلامات الأصلية وشفافية المعلومات.'
              : 'MR PROTEIN was created to deliver an elevated haircare discovery and concierge ordering experience across protein treatments, cold repair masks, shampoos, serums, and concentrated ampoules—while preserving the authentic packaging brands.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/collections">
              <Button variant="primary">{t.hero.exploreCta}</Button>
            </Link>
            <Link to="/contact">
              <Button variant="secondary">{t.nav.contact}</Button>
            </Link>
          </div>
        </div>

        <div className="aspect-[4/5] overflow-hidden border border-brand-border bg-brand-surface">
          <img
            src="/images/products/melina-hairova-set/main.webp"
            alt="MR PROTEIN"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}
