import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ArrowRight, MessageCircle, Sparkles } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { useBag } from '@/contexts/BagContext';
import {
  fetchActivePromotions,
  fetchArticles,
  fetchBundles,
  fetchCollections,
  fetchProducts,
  fetchTestimonials,
} from '@/services/catalogService';
import { buildGeneralConsultationMessage, buildWhatsAppUrl } from '@/services/whatsappService';
import type { Article, Bundle, Collection, Product, Promotion, Testimonial } from '@/types';
import { Button } from '@/components/ui/Button';
import { ProductCard } from '@/components/ui/ProductCard';
import { CollectionCard } from '@/components/ui/CollectionCard';
import { MotionReveal } from '@/components/ui/MotionReveal';

gsap.registerPlugin(ScrollTrigger);

export function HomePage() {
  const { lang, dir, t } = useLanguage();
  const { settings } = useSiteSettings();
  const { addItem } = useBag();
  const heroMediaRef = useRef<HTMLDivElement | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  useEffect(() => {
    void Promise.all([
      fetchProducts(),
      fetchCollections(),
      fetchBundles(),
      fetchArticles(),
      fetchActivePromotions(),
      fetchTestimonials(),
    ]).then(([p, c, b, a, promo, test]) => {
      setProducts(p);
      setCollections(c.filter((item) => item.featured));
      setBundles(b);
      setArticles(a.slice(0, 3));
      setPromotions(promo);
      setTestimonials(test);
    });
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !heroMediaRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to(heroMediaRef.current, {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: {
          trigger: heroMediaRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    });

    return () => ctx.revert();
  }, []);

  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);
  const featuredProduct = products.find((p) => p.isFeatured) || products[0];
  const consultationUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildGeneralConsultationMessage(lang)
  );

  return (
    <div>
      {/* Promotional Banner (from Admin Promotions if active) */}
      {promotions.length > 0 && (
        <div className="bg-brand-brown px-4 py-2.5 text-center text-xs text-brand-gold">
          {promotions[0].title[lang]} — {promotions[0].description[lang]}
        </div>
      )}

      {/* 1. Cinematic Hero */}
      <section className="relative flex min-h-[78vh] max-h-[820px] items-end overflow-hidden bg-brand-brown text-brand-canvas lg:items-center">
        <div ref={heroMediaRef} className="absolute inset-0">
          <img
            src={settings.heroImage || '/images/products/butterfly-candy-collagen/main.webp'}
            alt={settings.heroTitle[lang]}
            fetchPriority="high"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-brown via-brand-brown/65 to-brand-brown/30" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[1360px] px-4 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div className="max-w-2xl space-y-6">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-brand-gold">
              {t.hero.eyebrow}
            </p>
            <h1 className="font-editorial text-3xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
              {settings.heroTitle[lang]}
            </h1>
            <p className="text-base leading-relaxed text-brand-canvas/85 sm:text-lg">
              {settings.heroSubtitle[lang]}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/collections">
                <Button
                  variant="primary"
                  className="border-brand-gold bg-brand-gold text-brand-brown hover:bg-brand-surface"
                >
                  {t.hero.exploreCta}
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
              <a href={consultationUrl} target="_blank" rel="noopener noreferrer">
                <Button
                  variant="secondary"
                  className="border-brand-canvas/40 text-brand-canvas hover:bg-brand-canvas/10"
                >
                  <MessageCircle className="h-4 w-4" />
                  {t.hero.consultCta}
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Brand Introduction */}
      <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <MotionReveal className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand-gold-accessible">
            {lang === 'ar' ? 'تجربة MR PROTEIN' : 'THE MR PROTEIN EXPERIENCE'}
          </p>
          <h2 className="font-editorial mt-3 text-2xl font-semibold text-brand-brown sm:text-4xl">
            {lang === 'ar'
              ? 'منصة متكاملة لعناية الشعر الفاخرة… بتجربة استشارية شخصية'
              : 'A Curated Haircare Destination Guided by Personal Consultation'}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-brand-taupe sm:text-base">
            {lang === 'ar'
              ? 'نجمع لكِ خطوط العناية المتخصصة من علامات موثوقة مثل Melina Cosmetics وButterfly، من علاجات البروتين الخالية من الفورمالديهايد حتى الترميم البارد والشامبو والسيروم والأمبولات المركزة.'
              : 'We curate specialized haircare lines from trusted packaging brands including Melina Cosmetics and Butterfly—from formaldehyde-free smoothing treatments to cold repair masks, detox shampoos, serums, and concentrated ampoules.'}
          </p>
        </MotionReveal>
      </section>

      {/* 3. Featured Collections */}
      <section className="bg-brand-surface/55 py-16 lg:py-20">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
                {lang === 'ar' ? 'مجموعات العناية' : 'CURATED COLLECTIONS'}
              </p>
              <h2 className="font-editorial mt-2 text-2xl font-semibold text-brand-brown sm:text-3xl">
                {lang === 'ar' ? 'اختاري روتينك حسب احتياج شعرك' : 'Choose by Hair Ritual'}
              </h2>
            </div>
            <Link
              to="/collections"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-brown hover:text-brand-gold-accessible"
            >
              {t.common.viewAll}
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {collections.map((col) => (
              <CollectionCard key={col.id} collection={col} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Best-Selling Products */}
      <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
              {lang === 'ar' ? 'اختيارات مميزة' : 'CURATED HIGHLIGHTS'}
            </p>
            <h2 className="font-editorial mt-2 text-2xl font-semibold text-brand-brown sm:text-3xl">
              {lang === 'ar' ? 'المنتجات الأكثر طلبًا' : 'Most Requested Products'}
            </h2>
          </div>
          <Link
            to="/collections"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-brown hover:text-brand-gold-accessible"
          >
            {t.common.viewAll}
            <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 5. Featured Product Showcase */}
      {featuredProduct && (
        <section className="bg-brand-surface py-16 lg:py-24">
          <div className="mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-10 px-4 sm:px-8 lg:grid-cols-2 lg:px-12">
            <MotionReveal className="aspect-[3/4] overflow-hidden border border-brand-border bg-brand-canvas p-2">
              <img
                src={featuredProduct.images[0]?.mainWebp}
                alt={featuredProduct.name[lang]}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            </MotionReveal>

            <MotionReveal delay={0.1} className="space-y-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
                <Sparkles className="h-3.5 w-3.5" />
                {lang === 'ar' ? 'المنتج المختار' : 'FEATURED SHOWCASE'}
              </span>
              <h2 className="font-editorial text-3xl font-semibold text-brand-brown sm:text-4xl">
                {featuredProduct.name[lang]}
              </h2>
              <p className="text-sm leading-relaxed text-brand-taupe sm:text-base">
                {featuredProduct.description[lang]}
              </p>
              <ul className="space-y-2 text-sm text-brand-brown">
                {featuredProduct.benefits[lang].map((b, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-gold-accessible" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3 pt-2">
                {featuredProduct.availability !== 'out_of_stock' && (
                  <Button variant="primary" onClick={() => addItem(featuredProduct, 1)}>
                    {t.common.addToOrder}
                  </Button>
                )}
                <Link to={`/products/${featuredProduct.slug}`}>
                  <Button variant="secondary">{t.common.viewDetails}</Button>
                </Link>
              </div>
            </MotionReveal>
          </div>
        </section>
      )}

      {/* 6. Brand Story */}
      <section className="bg-brand-brown py-16 text-brand-canvas lg:py-24">
        <div className="mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-10 px-4 sm:px-8 lg:grid-cols-2 lg:px-12">
          <div className="space-y-5">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand-gold">
              {lang === 'ar' ? 'قصتنا وهويتنا' : 'OUR PHILOSOPHY'}
            </p>
            <h2 className="font-editorial text-3xl font-semibold leading-snug sm:text-4xl">
              {lang === 'ar'
                ? 'نؤمن أن العناية بالشعر تبدأ بالوضوح والاختيار الواعي'
                : 'Thoughtful Hair Care Starts with Clarity and Honesty'}
            </h2>
            <p className="text-sm leading-relaxed text-brand-canvas/80 sm:text-base">
              {lang === 'ar'
                ? 'في MR PROTEIN نعرض المنتجات ببياناتها الحقيقية وعلاماتها الأصلية دون مبالغة أو وعود وهمية، مع مرافقة العميل خطوة بخطوة عبر WhatsApp Business.'
                : 'At MR PROTEIN, every product is presented with its authentic packaging identity and transparent details—supported by real human guidance on WhatsApp Business.'}
            </p>
            <Link to="/about">
              <Button
                variant="secondary"
                className="mt-2 border-brand-gold text-brand-gold hover:bg-brand-gold/10"
              >
                {lang === 'ar' ? 'اقرأ قصتنا كاملة' : 'Read Our Story'}
              </Button>
            </Link>
          </div>

          <div className="aspect-[4/3] overflow-hidden border border-brand-gold/25 bg-brand-surface/10 p-2">
            <img
              src="/images/products/melina-lissia-set/main.webp"
              alt="MR PROTEIN Editorial"
              loading="lazy"
              className="h-full w-full object-contain"
            />
          </div>
        </div>
      </section>

      {/* 7. Haircare Routines & Bundles */}
      <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
              {lang === 'ar' ? 'مجموعات الروتين' : 'HAIR CARE ROUTINES'}
            </p>
            <h2 className="font-editorial mt-2 text-2xl font-semibold text-brand-brown sm:text-3xl">
              {lang === 'ar' ? 'الباقات والروتينات المتكاملة' : 'Curated Bundles & Sets'}
            </h2>
          </div>
          <Link
            to="/offers"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-brown hover:text-brand-gold-accessible"
          >
            {t.common.viewAll}
            <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {bundles.map((bundle) => (
            <div
              key={bundle.id}
              className="flex flex-col overflow-hidden border border-brand-border bg-brand-surface sm:flex-row"
            >
              <img
                src={bundle.image}
                alt={bundle.name[lang]}
                loading="lazy"
                className="h-64 w-full bg-brand-surface object-contain p-2 sm:h-auto sm:w-52"
              />
              <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                <div>
                  <h3 className="text-lg font-semibold text-brand-brown">
                    {bundle.name[lang]}
                  </h3>
                  <p className="mt-2 text-sm text-brand-taupe">{bundle.description[lang]}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-brand-gold-accessible">
                    {bundle.price !== null
                      ? `${bundle.price} ${bundle.currency}`
                      : t.common.priceMissing}
                  </span>
                  <Link to="/offers">
                    <Button variant="secondary" className="text-xs">
                      {t.common.viewDetails}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Beauty Editorial / Hair Care Journal */}
      <section className="bg-brand-surface/55 py-16 lg:py-20">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
                {lang === 'ar' ? 'مجلة العناية بالشعر' : 'BEAUTY EDITORIAL'}
              </p>
              <h2 className="font-editorial mt-2 text-2xl font-semibold text-brand-brown sm:text-3xl">
                {lang === 'ar' ? 'أدلة العناية والروتين اليومي' : 'Hair Care Journal'}
              </h2>
            </div>
            <Link
              to="/journal"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-brown hover:text-brand-gold-accessible"
            >
              {t.common.viewAll}
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {articles.map((article) => (
              <Link
                key={article.id}
                to={`/journal/${article.slug}`}
                className="group flex flex-col overflow-hidden border border-brand-border bg-brand-canvas sm:flex-row"
              >
                <img
                  src={article.coverImage}
                  alt={article.title[lang]}
                  loading="lazy"
                  className="h-56 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] sm:h-auto sm:w-52"
                />
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <span className="text-xs font-medium text-brand-gold-accessible">
                      {article.category[lang]}
                    </span>
                    <h3 className="mt-2 text-lg font-semibold text-brand-brown">
                      {article.title[lang]}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm text-brand-taupe">
                      {article.excerpt[lang]}
                    </p>
                  </div>
                  <span className="mt-4 text-xs text-brand-taupe">
                    {article.readTimeMinutes}{' '}
                    {lang === 'ar' ? 'دقائق قراءة' : 'min read'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Verified Testimonials (Only rendered when real verified reviews exist in Firestore) */}
      {settings.showTestimonials && testimonials.length > 0 && (
        <section className="bg-brand-blush/40 py-16 lg:py-20">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
            <h2 className="font-editorial mb-10 text-center text-2xl font-semibold text-brand-brown sm:text-3xl">
              {lang === 'ar' ? 'تجارب عملائنا الموثقة' : 'Verified Customer Experiences'}
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {testimonials.map((item) => (
                <blockquote
                  key={item.id}
                  className="border border-brand-border bg-brand-canvas p-6"
                >
                  <p className="text-sm leading-relaxed text-brand-brown">
                    “{item.quote[lang]}”
                  </p>
                  <footer className="mt-4 text-xs font-medium text-brand-gold-accessible">
                    {item.customerName} — {item.city}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. WhatsApp Concierge CTA */}
      <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="border border-brand-gold/50 bg-brand-surface px-6 py-12 text-center sm:px-12">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
            WHATSAPP BUSINESS CONCIERGE
          </p>
          <h2 className="font-editorial mt-3 text-2xl font-semibold text-brand-brown sm:text-3xl">
            {lang === 'ar'
              ? 'هل تحتاجين مساعدة في اختيار الروتين المناسب؟'
              : 'Need Help Selecting the Right Haircare Routine?'}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-brand-taupe">
            {lang === 'ar'
              ? 'تواصلي معنا مباشرة عبر WhatsApp Business للاستفسار عن أي منتج أو تأكيد طلبك.'
              : 'Connect with our team on WhatsApp Business for product guidance or order confirmation.'}
          </p>
          <p className="mt-2 text-xs text-brand-taupe">{settings.whatsappBusinessHours[lang]}</p>
          <div className="mt-6">
            <a href={consultationUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="whatsapp">
                <MessageCircle className="h-4 w-4" />
                {t.hero.consultCta}
              </Button>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
