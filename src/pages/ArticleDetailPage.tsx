import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { fetchArticles, fetchProducts } from '@/services/catalogService';
import type { Article, Product } from '@/types';
import { ProductCard } from '@/components/ui/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const [article, setArticle] = useState<Article | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.all([fetchArticles(), fetchProducts()]).then(([articles, products]) => {
      const found = articles.find((a) => a.slug === slug) ?? null;
      setArticle(found);
      if (found) {
        setRelatedProducts(products.filter((p) => found.relatedProductIds.includes(p.id)));
      }
      setLoading(false);
    });
  }, [slug]);

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-brand-taupe">{t.common.loading}</div>
    );
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-20">
        <EmptyState
          title={lang === 'ar' ? 'المقال غير موجود' : 'Article Not Found'}
          description={lang === 'ar' ? 'الرابط غير متوفر.' : 'This article is unavailable.'}
          action={
            <Link to="/journal">
              <Button variant="secondary">{t.nav.journal}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-8">
      <p className="text-xs font-medium text-brand-gold-accessible">{article.category[lang]}</p>
      <h1 className="font-editorial mt-2 text-3xl font-semibold text-brand-brown sm:text-4xl">
        {article.title[lang]}
      </h1>
      <p className="mt-2 text-xs text-brand-taupe">
        {article.publishedAt} • {article.readTimeMinutes}{' '}
        {lang === 'ar' ? 'دقائق قراءة' : 'min read'}
      </p>

      <div className="my-8 aspect-[16/9] overflow-hidden border border-brand-border bg-brand-surface">
        <img
          src={article.coverImage}
          alt={article.title[lang]}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="prose max-w-none text-base leading-loose text-brand-brown">
        <p>{article.content[lang]}</p>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-brand-border pt-10">
          <h2 className="font-editorial mb-6 text-2xl font-semibold text-brand-brown">
            {lang === 'ar' ? 'منتجات مقترحة من المقال' : 'Recommended Products'}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
