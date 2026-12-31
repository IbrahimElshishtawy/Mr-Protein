import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { fetchArticles } from '@/services/catalogService';
import type { Article } from '@/types';

export function JournalPage() {
  const { lang, t } = useLanguage();
  const [articles, setArticles] = useState<Article[]>([]);

  useEffect(() => {
    void fetchArticles().then(setArticles);
  }, []);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-12">
      <header className="mb-10 border-b border-brand-border pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
          BEAUTY EDITORIAL
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-brand-brown sm:text-4xl">
          {t.nav.journal}
        </h1>
      </header>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <Link
            key={article.id}
            to={`/journal/${article.slug}`}
            className="group flex flex-col overflow-hidden border border-brand-border bg-brand-canvas"
          >
            <div className="aspect-[4/3] overflow-hidden bg-brand-surface">
              <img
                src={article.coverImage}
                alt={article.title[lang]}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <span className="text-xs font-medium text-brand-gold-accessible">
                  {article.category[lang]}
                </span>
                <h2 className="mt-2 text-lg font-semibold text-brand-brown">
                  {article.title[lang]}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-brand-taupe">
                  {article.excerpt[lang]}
                </p>
              </div>
              <span className="mt-4 text-xs text-brand-taupe">
                {article.readTimeMinutes} {lang === 'ar' ? 'دقائق قراءة' : 'min read'}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
