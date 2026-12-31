import { describe, expect, it } from 'vitest';
import { INITIAL_PRODUCTS } from '@/data/catalogDraft';

describe('catalogDraft integrity', () => {
  it('contains all 15 unique products from the supplied product images', () => {
    expect(INITIAL_PRODUCTS).toHaveLength(15);
  });

  it('does not invent prices or mark unknown availability as in_stock', () => {
    for (const product of INITIAL_PRODUCTS) {
      expect(product.price).toBeNull();
      expect(product.availability).toBe('unknown');
      expect(product.missingFields).toContain('price');
    }
  });

  it('preserves authentic packaging brands (Melina Cosmetics / Butterfly)', () => {
    const brands = new Set(INITIAL_PRODUCTS.map((p) => p.packagingBrand));
    expect(brands.has('Melina Cosmetics')).toBe(true);
    expect(brands.has('Butterfly')).toBe(true);
  });
});
