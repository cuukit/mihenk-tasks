import { describe, expect, it } from 'vitest';
import { isEmail, isPostalCode } from './validation';

describe('isEmail', () => {
  it('accepts ordinary addresses', () => {
    expect(isEmail('ada@example.com')).toBe(true);
    expect(isEmail(' ada@example.co.uk ')).toBe(true);
  });

  it('rejects obvious mistakes', () => {
    expect(isEmail('ada@')).toBe(false);
    expect(isEmail('ada example.com')).toBe(false);
  });
});

describe('isPostalCode', () => {
  it('checks the pattern of known countries', () => {
    expect(isPostalCode('94107', 'US')).toBe(true);
    expect(isPostalCode('94107-1234', 'US')).toBe(true);
    expect(isPostalCode('9410', 'US')).toBe(false);
    expect(isPostalCode('SW1A 1AA', 'GB')).toBe(true);
    expect(isPostalCode('1011 AB', 'NL')).toBe(true);
  });

  it('accepts anything non-empty elsewhere', () => {
    expect(isPostalCode('X-1', 'FR')).toBe(true);
    expect(isPostalCode('  ', 'FR')).toBe(false);
  });
});
