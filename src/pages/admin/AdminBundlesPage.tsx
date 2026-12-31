import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminDeleteDoc, adminFetchAll, adminSaveDoc } from '@/services/adminService';
import type { Bundle } from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminBundlesPage() {
  const [items, setItems] = useState<Bundle[]>([]);
  const [slug, setSlug] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [price, setPrice] = useState('');

  const load = () => void adminFetchAll<Bundle>('bundles').then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !nameAr) return;
    await adminSaveDoc('bundles', slug, {
      id: slug,
      slug,
      name: { ar: nameAr, en: nameAr },
      description: { ar: '', en: '' },
      productIds: [],
      price: price ? Number(price) : null,
      currency: 'EGP',
      availability: 'unknown',
      image: '/images/products/melina-lissia-set/card.webp',
      published: true,
      missingFields: price ? [] : ['price'],
    });
    setSlug('');
    setNameAr('');
    setPrice('');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-brand-brown">إدارة الباقات</h1>
      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 border border-brand-border bg-brand-surface p-4 sm:grid-cols-4">
        <input placeholder="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <input placeholder="اسم الباقة" value={nameAr} onChange={(e) => setNameAr(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <input type="number" placeholder="السعر" value={price} onChange={(e) => setPrice(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <Button type="submit" variant="primary">إضافة باقة</Button>
      </form>
      <ul className="divide-y divide-brand-border border border-brand-border bg-brand-canvas">
        {items.map((b) => (
          <li key={b.id} className="flex items-center justify-between p-4 text-sm">
            <span>{b.name.ar} — {b.price ?? 'السعر غير محدد'}</span>
            <button type="button" onClick={() => void adminDeleteDoc('bundles', b.id).then(load)} className="text-brand-error" aria-label="Delete">
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
