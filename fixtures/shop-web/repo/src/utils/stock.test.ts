import { describe, expect, it } from 'vitest';
import { stockBadge, stockLevel } from './stock';

describe('stockLevel', () => {
  it.each([
    [0, 'out'],
    [1, 'low'],
    [5, 'low'],
    [6, 'in'],
  ] as const)('%i units is %s', (stock, level) => {
    expect(stockLevel(stock)).toBe(level);
  });
});

describe('stockBadge', () => {
  it('only speaks up when stock is out or low', () => {
    expect(stockBadge(0)).toBe('Out of stock');
    expect(stockBadge(3)).toBe('Only 3 left');
    expect(stockBadge(40)).toBeNull();
  });
});
