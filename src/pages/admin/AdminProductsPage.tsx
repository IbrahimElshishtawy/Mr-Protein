import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { INITIAL_CATEGORIES } from '@/data/catalogDraft';
import { adminDeleteDoc, adminFetchAll, adminSaveDoc, adminUploadImage } from '@/services/adminService';
import type { AvailabilityStatus, Product } from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  const load = () => {
    void adminFetchAll<Product>('products').then(setProducts).catch((e) => setStatusMsg(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.id || !editing.name?.ar || !editing.slug) return;
    const missingFields: string[] = [];
    if (editing.price == null) missingFields.push('price');
    if (!editing.availability || editing.availability === 'unknown') missingFields.push('availability');
    if (!editing.ingredients?.fullInci) missingFields.push('fullInci');
    if (!editing.usageInstructions?.ar?.length) missingFields.push('usageInstructions');

    try {
      await adminSaveDoc('products', editing.id, {
        ...editing,
        missingFields,
      } as Record<string, unknown>);
      setStatusMsg('تم حفظ المنتج بنجاح.');
      setEditing(null);
      load();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'تعذر الحفظ');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المنتج نهائيًا؟')) return;
    await adminDeleteDoc('products', id);
    load();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    try {
      const url = await adminUploadImage(file, `products/${editing.slug || 'uploads'}`);
      const newImg = {
        mainWebp: url,
        cardWebp: url,
        thumbWebp: url,
        fallbackJpg: url,
        storagePath: `products/${editing.slug || 'uploads'}/${file.name}`,
        alt: editing.name || { ar: '', en: '' },
      };
      setEditing({ ...editing, images: [newImg, ...(editing.images || [])] });
      setStatusMsg('تم رفع الصورة بنجاح.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'فشل رفع الصورة');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-brand-brown">إدارة المنتجات</h1>
        <Button
          variant="primary"
          onClick={() =>
            setEditing({
              id: `prod-${Date.now()}`,
              slug: `product-${Date.now()}`,
              sku: '',
              packagingBrand: 'Melina Cosmetics',
              name: { ar: '', en: '' },
              shortDescription: { ar: '', en: '' },
              description: { ar: '', en: '' },
              categoryId: 'protein-smoothing',
              collectionIds: [],
              price: null,
              compareAtPrice: null,
              currency: 'EGP',
              availability: 'unknown',
              sizeText: '',
              images: [],
              benefits: { ar: [], en: [] },
              ingredients: { verified: false, keyIngredients: [], fullInci: '' },
              usageInstructions: { ar: [], en: [] },
              hairTypes: [],
              isBestSeller: false,
              isFeatured: false,
              published: true,
              missingFields: ['price', 'availability'],
            })
          }
        >
          <Plus className="h-4 w-4" />
          إضافة منتج
        </Button>
      </div>

      {statusMsg && <p className="text-xs text-brand-gold-accessible">{statusMsg}</p>}

      {editing && (
        <form onSubmit={handleSave} className="space-y-4 border border-brand-border bg-brand-surface p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              placeholder="الاسم بالعربية *"
              required
              value={editing.name?.ar || ''}
              onChange={(e) => setEditing({ ...editing, name: { ar: e.target.value, en: editing.name?.en || '' } })}
              className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
            />
            <input
              placeholder="English Name"
              value={editing.name?.en || ''}
              onChange={(e) => setEditing({ ...editing, name: { ar: editing.name?.ar || '', en: e.target.value } })}
              className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
            />
            <input
              placeholder="Slug *"
              required
              value={editing.slug || ''}
              onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
              className="h-10 border border-brand-border bg-brand-canvas px-3 font-mono text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <input
              placeholder="SKU *"
              required
              value={editing.sku || ''}
              onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
              className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
            />
            <input
              placeholder="العلامة على العبوة *"
              required
              value={editing.packagingBrand || ''}
              onChange={(e) => setEditing({ ...editing, packagingBrand: e.target.value })}
              className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
            />
            <select
              value={editing.categoryId || 'protein-smoothing'}
              onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
              className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
            >
              {INITIAL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.name.ar}</option>
              ))}
            </select>
            <input
              placeholder="الحجم (مثال: 1000 ml)"
              value={editing.sizeText || ''}
              onChange={(e) => setEditing({ ...editing, sizeText: e.target.value })}
              className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <input
              type="number"
              min="0"
              placeholder="السعر (اتركه فارغًا إن لم يُحدد)"
              value={editing.price ?? ''}
              onChange={(e) => setEditing({ ...editing, price: e.target.value === '' ? null : Number(e.target.value) })}
              className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
            />
            <input
              type="number"
              min="0"
              placeholder="السعر قبل الخصم (اختياري)"
              value={editing.compareAtPrice ?? ''}
              onChange={(e) =>
                setEditing({ ...editing, compareAtPrice: e.target.value === '' ? null : Number(e.target.value) })
              }
              className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
            />
            <select
              value={editing.availability || 'unknown'}
              onChange={(e) => setEditing({ ...editing, availability: e.target.value as AvailabilityStatus })}
              className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
            >
              <option value="in_stock">متوفر</option>
              <option value="low_stock">كمية محدودة</option>
              <option value="out_of_stock">نفد المخزون</option>
              <option value="pre_order">طلب مسبق</option>
              <option value="unknown">غير محدد</option>
            </select>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} className="text-xs" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <textarea
              rows={2}
              placeholder="وصف مختصر (عربي)"
              value={editing.shortDescription?.ar || ''}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  shortDescription: { ar: e.target.value, en: editing.shortDescription?.en || '' },
                })
              }
              className="border border-brand-border bg-brand-canvas p-2.5 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Short Description (English)"
              value={editing.shortDescription?.en || ''}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  shortDescription: { ar: editing.shortDescription?.ar || '', en: e.target.value },
                })
              }
              className="border border-brand-border bg-brand-canvas p-2.5 text-sm"
            />
          </div>

          <textarea
            rows={2}
            placeholder="قائمة المكونات الكاملة (Full INCI — عند التحقق فقط)"
            value={editing.ingredients?.fullInci || ''}
            onChange={(e) =>
              setEditing({
                ...editing,
                ingredients: {
                  verified: Boolean(e.target.value.trim()),
                  keyIngredients: editing.ingredients?.keyIngredients || [],
                  fullInci: e.target.value,
                },
              })
            }
            className="w-full border border-brand-border bg-brand-canvas p-2.5 text-xs"
          />

          <div className="flex flex-wrap gap-6 text-xs">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.published ?? true}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              <span>منشور للعامة</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.isBestSeller ?? false}
                onChange={(e) => setEditing({ ...editing, isBestSeller: e.target.checked })}
              />
              <span>الأكثر مبيعًا</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.isFeatured ?? false}
                onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
              />
              <span>منتج مميز</span>
            </label>
          </div>

          <div className="flex gap-3">
            <Button type="submit" variant="primary">حفظ</Button>
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>إلغاء</Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto border border-brand-border bg-brand-canvas">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-brand-border bg-brand-surface text-xs text-brand-taupe">
            <tr>
              <th className="p-3 text-start">المنتج</th>
              <th className="p-3 text-start">SKU</th>
              <th className="p-3 text-start">السعر</th>
              <th className="p-3 text-start">التوفر</th>
              <th className="p-3 text-start">الحالة</th>
              <th className="p-3 text-start">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-medium">{p.name.ar}</td>
                <td className="p-3 font-mono text-xs">{p.sku}</td>
                <td className="p-3">{p.price ?? 'غير محدد'}</td>
                <td className="p-3 text-xs">{p.availability}</td>
                <td className="p-3 text-xs">{p.published ? 'منشور' : 'مخفي'}</td>
                <td className="flex items-center gap-3 p-3">
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    className="text-xs font-medium text-brand-gold-accessible underline"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(p.id)}
                    className="text-brand-error"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
