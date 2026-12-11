import { describe, expect, it } from 'vitest';
import { centsToInput, formatMoney, parseMoneyInput } from './money';

describe('formatMoney', () => {
  it('formats cents as US dollars by default', () => {
    expect(formatMoney(123456)).toBe('$1,234.56');
    expect(formatMoney(0)).toBe('$0.00');
  });

  it('follows the given locale', () => {
    expect(formatMoney(123456, 'de-DE').replace(/\s/g, ' ')).toBe('1.234,56 $');
  });
});

describe('parseMoneyInput', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12.99', 1299],
    ['$1,299.00', 129900],
    [' 0.05 ', 5],
  ])('parses %j', (input, cents) => {
    expect(parseMoneyInput(input)).toBe(cents);
  });

  it.each(['', 'abc', '12.999', '-3', '1.2.3'])('rejects %j', (input) => {
    expect(parseMoneyInput(input)).toBeNull();
  });
});

describe('centsToInput', () => {
  it('always shows two decimals', () => {
    expect(centsToInput(1250)).toBe('12.50');
    expect(centsToInput(7)).toBe('0.07');
  });
});
