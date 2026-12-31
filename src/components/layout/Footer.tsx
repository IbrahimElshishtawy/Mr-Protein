import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { buildGeneralConsultationMessage, buildWhatsAppUrl } from '@/services/whatsappService';

export function Footer() {
  const { lang, t } = useLanguage();
  const { settings } = useSiteSettings();

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildGeneralConsultationMessage(lang)
  );

  return (
    <footer className="border-t border-brand-gold/20 bg-brand-brown text-brand-canvas">
      <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <h2 className="font-en-serif text-2xl font-semibold tracking-[0.18em] text-brand-gold">
              MR PROTEIN
            </h2>
            <p className="text-sm leading-relaxed text-brand-canvas/80">
              {lang === 'ar'
                ? 'منصة متخصصة في عرض وتقديم منتجات العناية بالشعر الفاخرة مع خدمة استشارة وتأكيد طلبات مباشرة عبر WhatsApp Business.'
                : 'A curated destination for premium haircare products with personal consultation and order confirmation via WhatsApp Business.'}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-gold">
              {lang === 'ar' ? 'التسوق والاستكشاف' : 'Explore'}
            </h3>
            <ul className="space-y-2 text-sm text-brand-canvas/80">
              <li>
                <Link to="/collections" className="hover:text-brand-gold">
                  {t.nav.collections}
                </Link>
              </li>
              <li>
                <Link to="/offers" className="hover:text-brand-gold">
                  {t.nav.offers}
                </Link>
              </li>
              <li>
                <Link to="/bag" className="hover:text-brand-gold">
                  {t.nav.bag}
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-brand-gold">
                  {t.nav.trackOrder}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-gold">
              {lang === 'ar' ? 'العلامة والمعرفة' : 'Brand & Journal'}
            </h3>
            <ul className="space-y-2 text-sm text-brand-canvas/80">
              <li>
                <Link to="/about" className="hover:text-brand-gold">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link to="/journal" className="hover:text-brand-gold">
                  {t.nav.journal}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-brand-gold">
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-gold">
              {lang === 'ar' ? 'خدمة العملاء والقانونية' : 'Concierge & Legal'}
            </h3>
            <p className="text-xs text-brand-canvas/75">
              {settings.whatsappBusinessHours[lang]}
            </p>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[2px] border border-brand-gold/60 px-4 py-2 text-xs font-medium text-brand-gold transition-colors hover:bg-brand-gold/10"
            >
              <MessageCircle className="h-4 w-4" />
              {t.hero.consultCta}
            </a>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-brand-canvas/70">
              <Link to="/privacy-policy" className="hover:text-brand-gold">
                {lang === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}
              </Link>
              <Link to="/terms" className="hover:text-brand-gold">
                {lang === 'ar' ? 'الشروط والأحكام' : 'Terms & Conditions'}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-brand-canvas/15 pt-6 text-xs text-brand-canvas/65 sm:flex-row">
          <span>© {new Date().getFullYear()} MR PROTEIN. All rights reserved.</span>
          <Link to="/admin/login" className="hover:text-brand-gold">
            {lang === 'ar' ? 'دخول الإدارة' : 'Admin Portal'}
          </Link>
        </div>
      </div>
    </footer>
  );
}
