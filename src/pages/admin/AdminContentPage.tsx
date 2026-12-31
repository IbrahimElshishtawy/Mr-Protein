import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminDeleteDoc, adminFetchAll, adminSaveDoc } from '@/services/adminService';
import type { Article, Testimonial } from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminContentPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  const [editArticleId, setEditArticleId] = useState<string | null>(null);
  const [titleAr, setTitleAr] = useState('');
  const [slug, setSlug] = useState('');
  const [excerptAr, setExcerptAr] = useState('');
  const [contentAr, setContentAr] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [city, setCity] = useState('');
  const [quoteAr, setQuoteAr] = useState('');
  const [quoteEn, setQuoteEn] = useState('');
  const [verified, setVerified] = useState(true);

  const load = () => {
    void adminFetchAll<Article>('articles').then(setArticles).catch(() => {});
    void adminFetchAll<Testimonial>('testimonials').then(setTestimonials).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !titleAr) return;
    const id = editArticleId || slug;
    await adminSaveDoc('articles', id, {
      id,
      slug,
      title: { ar: titleAr, en: titleAr },
      excerpt: { ar: excerptAr, en: excerptAr },
      content: { ar: contentAr, en: contentAr },
      category: { ar: 'العناية بالشعر', en: 'Hair Care' },
      readTimeMinutes: 3,
      coverImage: '/images/products/melina-step-one-caviar-cold-treatment/card.webp',
      relatedProductIds: [],
      publishedAt: new Date().toISOString().slice(0, 10),
      published: true,
    });
    setEditArticleId(null);
    setSlug('');
    setTitleAr('');
    setExcerptAr('');
    setContentAr('');
    load();
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !city || !quoteAr) return;
    const id = `test-${Date.now()}`;
    await adminSaveDoc('testimonials', id, {
      id,
      customerName,
      city,
      quote: { ar: quoteAr, en: quoteEn || quoteAr },
      verified,
      published: true,
    });
    setCustomerName('');
    setCity('');
    setQuoteAr('');
    setQuoteEn('');
    load();
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold text-brand-brown">المحتوى والمجلة والتقييمات</h1>

      <form onSubmit={handleSaveArticle} className="space-y-3 border border-brand-border bg-brand-surface p-5">
        <h2 className="text-base font-semibold">{editArticleId ? 'تعديل المقال' : 'إضافة مقال لمجلة العناية بالشعر'}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input placeholder="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
          <input placeholder="عنوان المقال" value={titleAr} onChange={(e) => setTitleAr(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        </div>
        <input placeholder="مقتطف قصير" value={excerptAr} onChange={(e) => setExcerptAr(e.target.value)} className="h-10 w-full border border-brand-border bg-brand-canvas px-3 text-sm" />
        <textarea rows={3} placeholder="محتوى المقال" value={contentAr} onChange={(e) => setContentAr(e.target.value)} className="w-full border border-brand-border bg-brand-canvas p-3 text-sm" />
        <div className="flex gap-2">
          <Button type="submit" variant="primary">{editArticleId ? 'تحديث المقال' : 'نشر المقال'}</Button>
          {editArticleId && (
            <Button type="button" variant="secondary" onClick={() => { setEditArticleId(null); setSlug(''); setTitleAr(''); setExcerptAr(''); setContentAr(''); }}>
              إلغاء
            </Button>
          )}
        </div>
      </form>

      <div className="border border-brand-border bg-brand-canvas p-5">
        <h2 className="mb-3 text-base font-semibold">المقالات المنشورة ({articles.length})</h2>
        <ul className="divide-y divide-brand-border">
          {articles.map((a) => (
            <li key={a.id} className="flex items-center justify-between py-2 text-sm">
              <span>{a.title.ar}</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => { setEditArticleId(a.id); setSlug(a.slug); setTitleAr(a.title.ar); setExcerptAr(a.excerpt.ar); setContentAr(a.content.ar); }}
                  className="text-xs font-medium text-brand-gold-accessible underline"
                >
                  تعديل
                </button>
                <button type="button" onClick={() => void adminDeleteDoc('articles', a.id).then(load)} className="text-brand-error" aria-label="Delete">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={handleSaveTestimonial} className="space-y-3 border border-brand-border bg-brand-surface p-5">
        <h2 className="text-base font-semibold">إضافة رأي عميل موثق ({testimonials.length})</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input placeholder="اسم العميل *" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
          <input placeholder="المدينة *" value={city} onChange={(e) => setCity(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        </div>
        <textarea rows={2} placeholder="نص التجربة بالعربية *" value={quoteAr} onChange={(e) => setQuoteAr(e.target.value)} className="w-full border border-brand-border bg-brand-canvas p-2.5 text-sm" />
        <textarea rows={2} placeholder="Quote in English (optional)" value={quoteEn} onChange={(e) => setQuoteEn(e.target.value)} className="w-full border border-brand-border bg-brand-canvas p-2.5 text-sm" />
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
          <span>تقييم موثق من عميل فعلي</span>
        </label>
        <Button type="submit" variant="primary">حفظ التقييم</Button>
      </form>

      {testimonials.length > 0 && (
        <div className="border border-brand-border bg-brand-canvas p-5">
          <ul className="divide-y divide-brand-border">
            {testimonials.map((item) => (
              <li key={item.id} className="flex items-center justify-between py-2 text-sm">
                <span>{item.customerName} ({item.city}): “{item.quote.ar}”</span>
                <button type="button" onClick={() => void adminDeleteDoc('testimonials', item.id).then(load)} className="text-brand-error" aria-label="Delete">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
