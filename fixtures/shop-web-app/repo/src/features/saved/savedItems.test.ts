import { describe, expect, it } from 'vitest';
import { priceDrop, savedTotal, toSavedItem, type SavedItem } from './savedItems';

const item = (overrides: Partial<SavedItem> = {}): SavedItem => ({
  productId: 'p-1',
  name: 'Mug',
  price: 18,
  savedAt: '2026-03-01T10:00:00.000Z',
  ...overrides,
});

describe('toSavedItem', () => {
  it('keeps the price it was saved at', () => {
    expect(toSavedItem({ productId: 'p-1', name: 'Mug', price: 1800 }, new Date('2026-03-01T10:00:00.000Z'))).toEqual(
      item(),
    );
  });
});

describe('priceDrop', () => {
  it('reports a lower price', () => {
    expect(priceDrop(item({ price: 18 }), 1500)).toEqual({ was: 18, now: 15 });
  });

  it('says nothing when the price is the same or higher', () => {
    expect(priceDrop(item({ price: 18 }), 1800)).toBeNull();
    expect(priceDrop(item({ price: 18 }), 2000)).toBeNull();
  });
});

describe('savedTotal', () => {
  it('adds today’s prices and falls back to the saved one', () => {
    const items = [item({ productId: 'a', price: 10 }), item({ productId: 'b', price: 5.5 })];
    expect(savedTotal(items, (id) => (id === 'a' ? 900 : undefined))).toBe(14.5);
  });
});
