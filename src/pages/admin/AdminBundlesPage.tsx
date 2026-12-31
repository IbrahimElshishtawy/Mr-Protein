import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminDeleteDoc, adminFetchAll, adminSaveDoc } from '@/services/adminService';
import type { Bundle } from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminBundlesPage() {
  const [items, setItems] = useState<Bundle[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [slug, setSlug] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [price, setPrice] = useState('');

  const load = () => void adminFetchAll<Bundle>('bundles').then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !nameAr) return;
    const id = editId || slug;
    await adminSaveDoc('bundles', id, {
      id,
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
    setEditId(null);
    setSlug('');
    setNameAr('');
    setPrice('');
    load();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذه الباقة؟')) return;
    await adminDeleteDoc('bundles', id);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-brand-brown">إدارة الباقات</h1>
      <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 border border-brand-border bg-brand-surface p-4 sm:grid-cols-4">
        <input placeholder="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <input placeholder="اسم الباقة" value={nameAr} onChange={(e) => setNameAr(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <input type="number" min="0" placeholder="السعر" value={price} onChange={(e) => setPrice(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <div className="flex gap-2">
          <Button type="submit" variant="primary" fullWidth>{editId ? 'تحديث' : 'إضافة باقة'}</Button>
          {editId && (
            <Button type="button" variant="secondary" onClick={() => { setEditId(null); setSlug(''); setNameAr(''); setPrice(''); }}>
              إلغاء
            </Button>
          )}
        </div>
      </form>
      <ul className="divide-y divide-brand-border border border-brand-border bg-brand-canvas">
        {items.map((b) => (
          <li key={b.id} className="flex items-center justify-between p-4 text-sm">
            <span>{b.name.ar} — {b.price ?? 'السعر غير محدد'}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => { setEditId(b.id); setSlug(b.slug); setNameAr(b.name.ar); setPrice(b.price != null ? String(b.price) : ''); }}
                className="text-xs font-medium text-brand-gold-accessible underline"
              >
                تعديل
              </button>
              <button type="button" onClick={() => void handleDelete(b.id)} className="text-brand-error" aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
