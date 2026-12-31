import { z } from 'zod';

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  if (digits.startsWith('01') && digits.length === 11) return `+2${digits}`;
  return digits;
}

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, 'الاسم مطلوب (حرفان على الأقل)').max(80),
  phone: z
    .string()
    .trim()
    .min(8, 'رقم الهاتف غير صحيح')
    .max(20)
    .refine((v) => /\d{8,}/.test(v.replace(/\D/g, '')), 'يرجى إدخال رقم هاتف صحيح'),
  whatsappPhone: z.string().trim().max(20).optional().or(z.literal('')),
  governorate: z.string().trim().min(2, 'يرجى اختيار المحافظة').max(60),
  city: z.string().trim().min(2, 'يرجى إدخال المدينة / المنطقة').max(80),
  fullAddress: z.string().trim().min(8, 'يرجى كتابة العنوان التفصيلي').max(300),
  deliveryNotes: z.string().trim().max(300).optional().or(z.literal('')),
  orderNotes: z.string().trim().max(300).optional().or(z.literal('')),
});

export const orderTrackingSchema = z.object({
  orderRef: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^MRP-\d{8}-\d{4}$/, 'صيغة رقم الطلب غير صحيحة (مثال: MRP-20261231-0001)'),
  phone: z.string().trim().min(8, 'يرجى إدخال رقم الهاتف المسجل في الطلب'),
});

export const productAdminSchema = z.object({
  nameAr: z.string().trim().min(2, 'الاسم العربي مطلوب'),
  nameEn: z.string().trim().min(2, 'الاسم الإنجليزي مطلوب'),
  sku: z.string().trim().min(2, 'رمز المنتج SKU مطلوب'),
  packagingBrand: z.string().trim().min(2, 'العلامة على العبوة مطلوبة'),
  categoryId: z.string().trim().min(1, 'الفئة مطلوبة'),
  price: z.number().nonnegative().nullable(),
  availability: z.enum(['in_stock', 'low_stock', 'out_of_stock', 'pre_order', 'unknown']),
  sizeText: z.string().trim().optional(),
  shortDescriptionAr: z.string().trim().optional(),
  shortDescriptionEn: z.string().trim().optional(),
  published: z.boolean(),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
export type OrderTrackingValues = z.infer<typeof orderTrackingSchema>;
