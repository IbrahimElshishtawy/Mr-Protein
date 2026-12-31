import { describe, expect, it } from 'vitest';
import { checkoutSchema, normalizePhone, orderTrackingSchema } from '@/lib/validation';

describe('validation schemas', () => {
  it('normalizes Egyptian mobile numbers to E.164 format', () => {
    expect(normalizePhone('01012345678')).toBe('+201012345678');
    expect(normalizePhone('+201012345678')).toBe('+201012345678');
    expect(normalizePhone('00201012345678')).toBe('+201012345678');
  });

  it('validates complete checkout input without requiring payment fields', () => {
    const res = checkoutSchema.safeParse({
      customerName: 'نورة أحمد',
      phone: '01012345678',
      governorate: 'القاهرة',
      city: 'مدينة نصر',
      fullAddress: 'شارع عباس العقاد، عمارة 12',
    });
    expect(res.success).toBe(true);
  });

  it('rejects malformed order reference in tracking form', () => {
    const res = orderTrackingSchema.safeParse({
      orderRef: '12345',
      phone: '01012345678',
    });
    expect(res.success).toBe(false);
  });

  it('accepts valid MRP-YYYYMMDD-XXXX order reference', () => {
    const res = orderTrackingSchema.safeParse({
      orderRef: 'MRP-20261231-0042',
      phone: '01012345678',
    });
    expect(res.success).toBe(true);
  });
});
