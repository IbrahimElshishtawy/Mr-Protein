import React, { useState } from 'react';
import { INITIAL_PRODUCTS } from '@/data/catalogDraft';
import { adminUploadImage } from '@/services/adminService';

export function AdminMediaPage() {
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [status, setStatus] = useState('');

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await adminUploadImage(file, 'editorial');
      setUploadedUrls((prev) => [url, ...prev]);
      setStatus('تم رفع الصورة إلى Firebase Storage بنجاح.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'فشل الرفع');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-brand-brown">مكتبة الوسائط</h1>
        <label className="cursor-pointer border border-brand-brown bg-brand-brown px-4 py-2 text-xs font-medium text-brand-canvas">
          رفع صورة جديدة
          <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
        </label>
      </div>

      {status && <p className="text-xs text-brand-gold-accessible">{status}</p>}

      {uploadedUrls.length > 0 && (
        <div className="space-y-2 border border-brand-border bg-brand-surface p-4">
          <p className="text-xs font-semibold">الصور المرفوعة حديثًا:</p>
          {uploadedUrls.map((u) => (
            <p key={u} className="truncate font-mono text-xs">{u}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {INITIAL_PRODUCTS.map((p) => (
          <div key={p.id} className="border border-brand-border bg-brand-canvas p-2">
            <img src={p.images[0]?.thumbWebp} alt={p.name.ar} className="aspect-[3/4] w-full object-cover" />
            <p className="mt-2 truncate text-xs font-medium">{p.slug}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
