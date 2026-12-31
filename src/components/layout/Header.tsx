import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Globe, Menu, PackageSearch, ShoppingBag, X } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useBag } from '@/contexts/BagContext';

export function Header() {
  const { lang, toggleLang, t } = useLanguage();
  const { totalCount, openDrawer } = useBag();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: t.nav.home },
    { to: '/collections', label: t.nav.collections },
    { to: '/offers', label: t.nav.offers },
    { to: '/journal', label: t.nav.journal },
    { to: '/about', label: t.nav.about },
    { to: '/contact', label: t.nav.contact },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-brand-border bg-brand-canvas/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-4 sm:px-8 lg:h-20 lg:px-12">
        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-brand-brown lg:hidden"
          aria-label={lang === 'ar' ? 'فتح القائمة' : 'Open menu'}
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Brand Wordmark */}
        <Link
          to="/"
          className="font-en-serif text-xl font-semibold tracking-[0.18em] text-brand-brown sm:text-2xl"
        >
          MR PROTEIN
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main Navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-brand-gold-accessible'
                    : 'text-brand-brown/85 hover:text-brand-gold-accessible'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Utilities */}
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/track-order"
            className="hidden min-h-[44px] items-center gap-1.5 px-2.5 text-xs font-medium text-brand-brown/85 hover:text-brand-gold-accessible sm:inline-flex"
            title={t.nav.trackOrder}
          >
            <PackageSearch className="h-4 w-4" />
            <span className="hidden md:inline">{t.nav.trackOrder}</span>
          </Link>

          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex min-h-[44px] items-center gap-1 px-2.5 text-xs font-medium text-brand-brown hover:text-brand-gold-accessible"
            aria-label={lang === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
          >
            <Globe className="h-4 w-4" />
            <span>{lang === 'ar' ? 'EN' : 'AR'}</span>
          </button>

          <button
            type="button"
            onClick={openDrawer}
            className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-brand-brown hover:text-brand-gold-accessible"
            aria-label={t.nav.bag}
          >
            <ShoppingBag className="h-5 w-5" />
            {totalCount > 0 && (
              <span className="absolute end-1 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-brown px-1 text-[10px] font-semibold text-brand-canvas">
                {totalCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>

      {/* Mobile Drawer (outside header so backdrop-blur doesn't trap fixed positioning) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] flex lg:hidden">
          <div
            className="fixed inset-0 bg-brand-brown/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto bg-brand-canvas p-6 shadow-editorial">
            <div className="flex items-center justify-between border-b border-brand-border pb-4">
              <span className="font-en-serif text-lg font-semibold tracking-[0.16em] text-brand-brown">
                MR PROTEIN
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-brand-brown"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-6 flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-[2px] px-3 py-3 text-sm font-medium ${
                      isActive ? 'bg-brand-surface text-brand-gold-accessible' : 'text-brand-brown'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <NavLink
                to="/track-order"
                onClick={() => setMobileOpen(false)}
                className="rounded-[2px] px-3 py-3 text-sm font-medium text-brand-brown"
              >
                {t.nav.trackOrder}
              </NavLink>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
