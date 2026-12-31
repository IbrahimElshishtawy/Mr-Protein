import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminDeleteDoc, adminFetchAll, adminSaveDoc } from '@/services/adminService';
import type { Collection } from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminCollectionsPage() {
  const [items, setItems] = useState<Collection[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [slug, setSlug] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');

  const load = () => void adminFetchAll<Collection>('collections').then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !nameAr) return;
    const id = editId || slug;
    await adminSaveDoc('collections', id, {
      id,
      slug,
      name: { ar: nameAr, en: nameEn || nameAr },
      subtitle: { ar: '', en: '' },
      description: { ar: '', en: '' },
      image: '/images/products/melina-hairova-set/card.webp',
      featured: true,
      published: true,
    });
    setEditId(null);
    setSlug('');
    setNameAr('');
    setNameEn('');
    load();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذه المجموعة؟')) return;
    await adminDeleteDoc('collections', id);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-brand-brown">إدارة المجموعات</h1>
      <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 border border-brand-border bg-brand-surface p-4 sm:grid-cols-4">
        <input placeholder="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <input placeholder="الاسم بالعربية" value={nameAr} onChange={(e) => setNameAr(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <input placeholder="English Name" value={nameEn} onChange={(e) => setNameEn(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <div className="flex gap-2">
          <Button type="submit" variant="primary" fullWidth>{editId ? 'تحديث' : 'حفظ المجموعة'}</Button>
          {editId && (
            <Button type="button" variant="secondary" onClick={() => { setEditId(null); setSlug(''); setNameAr(''); setNameEn(''); }}>
              إلغاء
            </Button>
          )}
        </div>
      </form>
      <ul className="divide-y divide-brand-border border border-brand-border bg-brand-canvas">
        {items.map((col) => (
          <li key={col.id} className="flex items-center justify-between p-4 text-sm">
            <span>{col.name.ar} — <span className="font-mono text-xs">{col.slug}</span></span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => { setEditId(col.id); setSlug(col.slug); setNameAr(col.name.ar); setNameEn(col.name.en); }}
                className="text-xs font-medium text-brand-gold-accessible underline"
              >
                تعديل
              </button>
              <button type="button" onClick={() => void handleDelete(col.id)} className="text-brand-error" aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
