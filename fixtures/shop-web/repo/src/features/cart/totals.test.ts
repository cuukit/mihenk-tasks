import { describe, expect, it } from 'vitest';
import type { CartLine } from './cartReducer';
import { computeTotals, SHIPPING_FLAT_RATE } from './totals';

const line = (price: number, quantity: number): CartLine => ({
  productId: `p-${price}`,
  name: `Item ${price}`,
  price,
  quantity,
  stock: 99,
});

describe('computeTotals', () => {
  it('is all zero for an empty cart', () => {
    expect(computeTotals([])).toMatchObject({ itemCount: 0, subtotal: 0, shipping: 0, total: 0 });
  });

  it('charges flat shipping on small orders', () => {
    const totals = computeTotals([line(1250, 2)]);
    expect(totals).toMatchObject({ itemCount: 2, subtotal: 2500, shipping: SHIPPING_FLAT_RATE, total: 2999 });
    expect(totals.freeShippingRemaining).toBe(2500);
  });

  it('ships large orders free', () => {
    const totals = computeTotals([line(4900, 1), line(1400, 2)]);
    expect(totals).toMatchObject({ subtotal: 7700, shipping: 0, total: 7700, freeShippingRemaining: 0 });
  });
});
