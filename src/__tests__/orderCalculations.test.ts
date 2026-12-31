import { describe, expect, it } from 'vitest';

function calculateOrderTotals(
  items: Array<{ unitPrice: number | null; quantity: number }>,
  deliveryFee: number | null
) {
  const hasUnpricedItems = items.some((i) => i.unitPrice === null);
  const subtotal = hasUnpricedItems
    ? null
    : items.reduce((sum, i) => sum + (i.unitPrice ?? 0) * i.quantity, 0);
  const total = subtotal !== null ? subtotal + (deliveryFee ?? 0) : null;
  return { hasUnpricedItems, subtotal, total };
}

describe('server-side order total calculation', () => {
  it('computes subtotal and total when all items are priced', () => {
    const res = calculateOrderTotals(
      [
        { unitPrice: 450, quantity: 2 },
        { unitPrice: 200, quantity: 1 },
      ],
      60
    );
    expect(res).toEqual({ hasUnpricedItems: false, subtotal: 1100, total: 1160 });
  });

  it('returns null totals when any item lacks a verified price', () => {
    const res = calculateOrderTotals(
      [
        { unitPrice: 450, quantity: 1 },
        { unitPrice: null, quantity: 1 },
      ],
      60
    );
    expect(res).toEqual({ hasUnpricedItems: true, subtotal: null, total: null });
  });
});
