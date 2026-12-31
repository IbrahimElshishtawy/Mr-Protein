import { Mail, MessageCircle, Clock } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { buildGeneralConsultationMessage, buildWhatsAppUrl } from '@/services/whatsappService';
import { Button } from '@/components/ui/Button';

export function ContactPage() {
  const { lang, t } = useLanguage();
  const { settings } = useSiteSettings();
  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildGeneralConsultationMessage(lang)
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-8">
      <header className="mb-10 border-b border-brand-border pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
          CONCIERGE & SUPPORT
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-brand-brown sm:text-4xl">
          {t.nav.contact}
        </h1>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-4 border border-brand-border bg-brand-surface p-6">
          <MessageCircle className="h-6 w-6 text-brand-gold-accessible" />
          <h2 className="text-lg font-semibold text-brand-brown">WhatsApp Business</h2>
          <p className="text-sm text-brand-taupe">
            {lang === 'ar'
              ? 'للاستفسارات عن المنتجات، الاستشارات، أو متابعة الطلبات.'
              : 'For product inquiries, routine guidance, or order follow-ups.'}
          </p>
          <a href={waUrl} target="_blank" rel="noopener noreferrer" className="inline-block">
            <Button variant="whatsapp">{t.hero.consultCta}</Button>
          </a>
        </div>

        <div className="space-y-4 border border-brand-border bg-brand-canvas p-6">
          <Clock className="h-6 w-6 text-brand-gold-accessible" />
          <h2 className="text-lg font-semibold text-brand-brown">
            {lang === 'ar' ? 'ساعات العمل' : 'Business Hours'}
          </h2>
          <p className="text-sm text-brand-taupe">{settings.whatsappBusinessHours[lang]}</p>
          {settings.contactEmail && (
            <p className="flex items-center gap-2 text-sm text-brand-brown">
              <Mail className="h-4 w-4 text-brand-gold-accessible" />
              <span>{settings.contactEmail}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
