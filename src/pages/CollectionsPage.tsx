import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { fetchCategories, fetchCollections, fetchProducts } from '@/services/catalogService';
import type { Category, Collection, Product } from '@/types';
import { ProductCard } from '@/components/ui/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';

export function CollectionsPage() {
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'all'
  );
  const [selectedCollection, setSelectedCollection] = useState(
    searchParams.get('collection') || 'all'
  );
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'name'>('default');

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedCollection(searchParams.get('collection') || 'all');
  }, [searchParams]);

  useEffect(() => {
    void Promise.all([fetchProducts(), fetchCategories(), fetchCollections()]).then(
      ([p, cat, col]) => {
        setProducts(p);
        setCategories(cat);
        setCollections(col);
        setLoading(false);
      }
    );
  }, []);

  const brands = useMemo(
    () => Array.from(new Set(products.map((p) => p.packagingBrand))),
    [products]
  );

  const activeCollectionObj = useMemo(
    () =>
      selectedCollection === 'all'
        ? null
        : collections.find(
            (c) => c.slug === selectedCollection || c.id === selectedCollection
          ) ?? null,
    [collections, selectedCollection]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (selectedCollection !== 'all') {
        const col = collections.find(
          (c) => c.slug === selectedCollection || c.id === selectedCollection
        );
        if (col && !p.collectionIds.includes(col.id)) return false;
      }
      if (selectedBrand !== 'all' && p.packagingBrand !== selectedBrand) return false;
      if (q) {
        const hay = `${p.name.ar} ${p.name.en} ${p.packagingBrand} ${p.sku} ${p.shortDescription.ar} ${p.shortDescription.en}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name[lang].localeCompare(b.name[lang]));
    }
    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return list;
  }, [products, collections, searchQuery, selectedCategory, selectedCollection, selectedBrand, sortBy, lang]);

  const resetAll = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedCollection('all');
    setSelectedBrand('all');
    setSortBy('default');
    setSearchParams({});
  };

  const clearCollectionFilter = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('collection');
    setSearchParams(next);
    setSelectedCollection('all');
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-12">
      <header className="mb-10 border-b border-brand-border pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand-gold-accessible">
          {lang === 'ar' ? 'الكتالوج الكامل' : 'COMPLETE CATALOG'}
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-brand-brown sm:text-4xl">
          {activeCollectionObj ? activeCollectionObj.name[lang] : t.nav.collections}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-taupe">
          {activeCollectionObj
            ? activeCollectionObj.description[lang]
            : lang === 'ar'
              ? 'تصفحي جميع منتجات العناية بالشعر حسب الفئة أو العلامة أو المجموعة.'
              : 'Browse all haircare products by category, packaging brand, or collection.'}
        </p>
        {activeCollectionObj && (
          <button
            type="button"
            onClick={clearCollectionFilter}
            className="mt-3 inline-flex items-center gap-1.5 border border-brand-border bg-brand-surface px-3 py-1.5 text-xs text-brand-brown hover:border-brand-gold-accessible"
          >
            <X className="h-3.5 w-3.5" />
            {lang === 'ar' ? 'إلغاء فلتر المجموعة' : 'Clear Collection Filter'}
          </button>
        )}
      </header>

      {/* Search & Filters */}
      <div className="mb-8 grid grid-cols-1 gap-3 rounded-[2px] border border-brand-border bg-brand-surface/60 p-4 md:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="h-11 w-full rounded-[2px] border border-brand-border bg-brand-canvas pe-3 ps-10 text-sm text-brand-brown"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label={lang === 'ar' ? 'تصفية حسب الفئة' : 'Filter by category'}
          className="h-11 rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm text-brand-brown"
        >
          <option value="all">{t.common.allCategories}</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name[lang]}
            </option>
          ))}
        </select>

        <select
          value={selectedBrand}
          onChange={(e) => setSelectedBrand(e.target.value)}
          aria-label={t.common.packagingBrand}
          className="h-11 rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm text-brand-brown"
        >
          <option value="all">{lang === 'ar' ? 'كل العلامات' : 'All Brands'}</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-brand-taupe" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label={lang === 'ar' ? 'ترتيب' : 'Sort'}
            className="h-11 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm text-brand-brown"
          >
            <option value="default">{lang === 'ar' ? 'الترتيب الافتراضي' : 'Default Order'}</option>
            <option value="name">{lang === 'ar' ? 'الاسم (أ-ي)' : 'Name (A-Z)'}</option>
            <option value="price_asc">{lang === 'ar' ? 'السعر: الأقل أولاً' : 'Price: Low to High'}</option>
            <option value="price_desc">{lang === 'ar' ? 'السعر: الأعلى أولاً' : 'Price: High to Low'}</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <p className="py-12 text-center text-sm text-brand-taupe">{t.common.loading}</p>
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          title={lang === 'ar' ? 'لا توجد منتجات مطابقة' : 'No matching products'}
          description={
            lang === 'ar'
              ? 'جربي تعديل كلمات البحث أو إعادة ضبط الفلاتر لعرض جميع المنتجات.'
              : 'Try adjusting your search or resetting filters to view all products.'
          }
          action={
            <Button variant="secondary" onClick={resetAll}>
              {t.common.resetFilters}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
