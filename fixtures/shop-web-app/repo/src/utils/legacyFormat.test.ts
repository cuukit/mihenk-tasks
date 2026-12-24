import { describe, expect, it } from 'vitest';
import { formatPrice, toDollars } from './legacyFormat';

describe('formatPrice', () => {
  it('writes dollars with two decimals and thousands separators', () => {
    expect(formatPrice(12.5)).toBe('$12.50');
    expect(formatPrice(1234.5)).toBe('$1,234.50');
    expect(formatPrice(0)).toBe('$0.00');
  });
});

describe('toDollars', () => {
  it('divides cents by a hundred', () => {
    expect(toDollars(2999)).toBe(29.99);
  });
});
