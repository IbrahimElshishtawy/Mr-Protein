import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  const { lang, t } = useLanguage();

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="text-xs font-medium uppercase tracking-[0.22em] text-brand-gold-accessible">
        404
      </p>
      <h1 className="font-editorial mt-2 text-3xl font-semibold text-brand-brown sm:text-4xl">
        {lang === 'ar' ? 'الصفحة غير موجودة' : 'Page Not Found'}
      </h1>
      <p className="mt-3 text-sm text-brand-taupe">
        {lang === 'ar'
          ? 'عذرًا، الصفحة التي تبحثين عنها غير متوفرة أو تم نقلها.'
          : 'Sorry, the page you are looking for could not be found.'}
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/">
          <Button variant="primary">{t.nav.home}</Button>
        </Link>
        <Link to="/collections">
          <Button variant="secondary">{t.nav.collections}</Button>
        </Link>
      </div>
    </div>
  );
}
