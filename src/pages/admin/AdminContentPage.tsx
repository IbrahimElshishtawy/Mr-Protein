import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminDeleteDoc, adminFetchAll, adminSaveDoc } from '@/services/adminService';
import type { Article, Testimonial } from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminContentPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [titleAr, setTitleAr] = useState('');
  const [slug, setSlug] = useState('');
  const [excerptAr, setExcerptAr] = useState('');
  const [contentAr, setContentAr] = useState('');

  const load = () => {
    void adminFetchAll<Article>('articles').then(setArticles).catch(() => {});
    void adminFetchAll<Testimonial>('testimonials').then(setTestimonials).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !titleAr) return;
    await adminSaveDoc('articles', slug, {
      id: slug,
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
    setSlug('');
    setTitleAr('');
    setExcerptAr('');
    setContentAr('');
    load();
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold text-brand-brown">المحتوى والمجلة والتقييمات</h1>

      <form onSubmit={handleSaveArticle} className="space-y-3 border border-brand-border bg-brand-surface p-5">
        <h2 className="text-base font-semibold">إضافة مقال لمجلة العناية بالشعر</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input placeholder="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
          <input placeholder="عنوان المقال" value={titleAr} onChange={(e) => setTitleAr(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        </div>
        <input placeholder="مقتطف قصير" value={excerptAr} onChange={(e) => setExcerptAr(e.target.value)} className="h-10 w-full border border-brand-border bg-brand-canvas px-3 text-sm" />
        <textarea rows={3} placeholder="محتوى المقال" value={contentAr} onChange={(e) => setContentAr(e.target.value)} className="w-full border border-brand-border bg-brand-canvas p-3 text-sm" />
        <Button type="submit" variant="primary">نشر المقال</Button>
      </form>

      <div className="border border-brand-border bg-brand-canvas p-5">
        <h2 className="mb-3 text-base font-semibold">المقالات المنشورة ({articles.length})</h2>
        <ul className="divide-y divide-brand-border">
          {articles.map((a) => (
            <li key={a.id} className="flex items-center justify-between py-2 text-sm">
              <span>{a.title.ar}</span>
              <button type="button" onClick={() => void adminDeleteDoc('articles', a.id).then(load)} className="text-brand-error" aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="border border-brand-border bg-brand-canvas p-5">
        <h2 className="mb-2 text-base font-semibold">آراء العملاء الموثقة ({testimonials.length})</h2>
        <p className="text-xs text-brand-taupe">لا تُنشر التقييمات على الواجهة إلا بعد توثيقها هنا وتفعيل عرضها من الإعدادات.</p>
      </div>
    </div>
  );
}
