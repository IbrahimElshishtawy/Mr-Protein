import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { adminSaveSettings } from '@/services/adminService';
import type { SiteSettings } from '@/types';
import { Button } from '@/components/ui/Button';

export function AdminSettingsPage() {
  const { settings, refreshSettings } = useSiteSettings();
  const [form, setForm] = useState<SiteSettings>(settings);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminSaveSettings(form);
      await refreshSettings();
      setMsg('تم حفظ الإعدادات بنجاح.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold text-brand-brown">إعدادات الموقع وWhatsApp Business</h1>
      {msg && <p className="text-xs text-brand-gold-accessible">{msg}</p>}

      {!form.whatsappNumber.trim() && (
        <div className="flex items-center gap-2 border border-brand-warning bg-brand-warning/10 p-3 text-xs text-brand-warning">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>تنبيه: لم يتم ضبط رقم WhatsApp Business بعد. يرجى إدخال الرقم بالمفتاح الدولي قبل الإطلاق.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4 border border-brand-border bg-brand-surface p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium">اسم العلامة</label>
            <input
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="h-11 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">رقم WhatsApp Business (بالمفتاح الدولي)</label>
            <input
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder="201000000000"
              className="h-11 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">العملة</label>
            <input
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="h-11 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">تكلفة التوصيل الافتراضية</label>
            <input
              type="number"
              min="0"
              value={form.deliveryFee ?? ''}
              onChange={(e) =>
                setForm({ ...form, deliveryFee: e.target.value === '' ? null : Number(e.target.value) })
              }
              className="h-11 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">البريد الإلكتروني للتواصل</label>
            <input
              value={form.contactEmail || ''}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="h-11 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">ساعات العمل (عربي)</label>
            <input
              value={form.whatsappBusinessHours.ar}
              onChange={(e) =>
                setForm({ ...form, whatsappBusinessHours: { ...form.whatsappBusinessHours, ar: e.target.value } })
              }
              className="h-11 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Business Hours (EN)</label>
            <input
              value={form.whatsappBusinessHours.en}
              onChange={(e) =>
                setForm({ ...form, whatsappBusinessHours: { ...form.whatsappBusinessHours, en: e.target.value } })
              }
              className="h-11 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">عنوان الهيرو (عربي)</label>
            <input
              value={form.heroTitle.ar}
              onChange={(e) => setForm({ ...form, heroTitle: { ...form.heroTitle, ar: e.target.value } })}
              className="h-11 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Hero Title (EN)</label>
            <input
              value={form.heroTitle.en}
              onChange={(e) => setForm({ ...form, heroTitle: { ...form.heroTitle, en: e.target.value } })}
              className="h-11 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <input
            placeholder="Instagram URL"
            value={form.instagramUrl || ''}
            onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
            className="h-10 border border-brand-border bg-brand-canvas px-3 text-xs"
          />
          <input
            placeholder="Facebook URL"
            value={form.facebookUrl || ''}
            onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
            className="h-10 border border-brand-border bg-brand-canvas px-3 text-xs"
          />
          <input
            placeholder="TikTok URL"
            value={form.tiktokUrl || ''}
            onChange={(e) => setForm({ ...form, tiktokUrl: e.target.value })}
            className="h-10 border border-brand-border bg-brand-canvas px-3 text-xs"
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.showTestimonials}
            onChange={(e) => setForm({ ...form, showTestimonials: e.target.checked })}
          />
          <span>إظهار قسم آراء العملاء الموثقة في الصفحة الرئيسية</span>
        </label>

        <Button type="submit" variant="primary">حفظ الإعدادات</Button>
      </form>
    </div>
  );
}
