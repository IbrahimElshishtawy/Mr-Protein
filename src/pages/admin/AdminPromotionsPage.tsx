import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminDeleteDoc, adminFetchAll, adminSaveDoc } from '@/services/adminService';
import type { Promotion } from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminPromotionsPage() {
  const [items, setItems] = useState<Promotion[]>([]);
  const [titleAr, setTitleAr] = useState('');
  const [code, setCode] = useState('');

  const load = () => void adminFetchAll<Promotion>('promotions').then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleAr) return;
    const id = `promo-${Date.now()}`;
    await adminSaveDoc('promotions', id, {
      id,
      title: { ar: titleAr, en: titleAr },
      code,
      description: { ar: '', en: '' },
      active: true,
    });
    setTitleAr('');
    setCode('');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-brand-brown">إدارة العروض الترويجية</h1>
      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 border border-brand-border bg-brand-surface p-4 sm:grid-cols-3">
        <input placeholder="عنوان العرض" value={titleAr} onChange={(e) => setTitleAr(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <input placeholder="كود الخصم (اختياري)" value={code} onChange={(e) => setCode(e.target.value)} className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm" />
        <Button type="submit" variant="primary">إضافة عرض</Button>
      </form>
      <ul className="divide-y divide-brand-border border border-brand-border bg-brand-canvas">
        {items.map((p) => (
          <li key={p.id} className="flex items-center justify-between p-4 text-sm">
            <span>{p.title.ar} {p.code ? `(${p.code})` : ''}</span>
            <button type="button" onClick={() => void adminDeleteDoc('promotions', p.id).then(load)} className="text-brand-error" aria-label="Delete">
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
