import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminDeleteDoc, adminFetchAll, adminSaveDoc } from '@/services/adminService';
import type { Category } from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminCategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [slug, setSlug] = useState('');

  const load = () => void adminFetchAll<Category>('categories').then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr || !slug) return;
    const id = editId || slug;
    await adminSaveDoc('categories', id, {
      id,
      slug,
      name: { ar: nameAr, en: nameEn || nameAr },
      description: { ar: '', en: '' },
      order: items.length + 1,
      published: true,
    });
    setEditId(null);
    setNameAr('');
    setNameEn('');
    setSlug('');
    load();
  };

  const handleEdit = (cat: Category) => {
    setEditId(cat.id);
    setSlug(cat.slug);
    setNameAr(cat.name.ar);
    setNameEn(cat.name.en);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذه الفئة؟')) return;
    await adminDeleteDoc('categories', id);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-brand-brown">إدارة الفئات</h1>
      <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 border border-brand-border bg-brand-surface p-4 sm:grid-cols-4">
        <input placeholder="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <input placeholder="الاسم بالعربية" value={nameAr} onChange={(e) => setNameAr(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <input placeholder="English Name" value={nameEn} onChange={(e) => setNameEn(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <div className="flex gap-2">
          <Button type="submit" variant="primary" fullWidth>{editId ? 'تحديث' : 'إضافة فئة'}</Button>
          {editId && (
            <Button type="button" variant="secondary" onClick={() => { setEditId(null); setSlug(''); setNameAr(''); setNameEn(''); }}>
              إلغاء
            </Button>
          )}
        </div>
      </form>
      <ul className="divide-y divide-brand-border border border-brand-border bg-brand-canvas">
        {items.map((cat) => (
          <li key={cat.id} className="flex items-center justify-between p-4 text-sm">
            <span>{cat.name.ar} ({cat.name.en}) — <span className="font-mono text-xs">{cat.slug}</span></span>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => handleEdit(cat)} className="text-xs font-medium text-brand-gold-accessible underline">تعديل</button>
              <button type="button" onClick={() => void handleDelete(cat.id)} className="text-brand-error" aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
