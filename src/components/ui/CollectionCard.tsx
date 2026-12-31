import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Collection } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';

export function CollectionCard({ collection }: { collection: Collection }) {
  const { lang, dir } = useLanguage();
  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <Link
      to={`/collections?collection=${collection.slug}`}
      className="group relative flex flex-col overflow-hidden border border-brand-border bg-brand-surface transition-shadow duration-300 hover:shadow-subtle"
    >
      <div className="aspect-[3/4] overflow-hidden bg-brand-surface p-1.5">
        <img
          src={collection.image}
          alt={collection.name[lang]}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-500 ease-luxury group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 p-5">
        <div>
          <p className="text-xs font-medium text-brand-gold-accessible">
            {collection.subtitle[lang]}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-brand-brown">
            {collection.name[lang]}
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-brown group-hover:text-brand-gold-accessible">
          {lang === 'ar' ? 'استكشف المجموعة' : 'Explore Collection'}
          <ArrowIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
