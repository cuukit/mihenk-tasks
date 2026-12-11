import { describe, expect, it } from 'vitest';
import { parseDuration } from './duration.ts';

describe('parseDuration', () => {
  it('reads hours and minutes', () => {
    expect(parseDuration('1h 30m')).toBe(90);
    expect(parseDuration('45m')).toBe(45);
    expect(parseDuration('2h')).toBe(120);
    expect(parseDuration(' 1H 5M ')).toBe(65);
  });

  it('takes a bare number as minutes', () => {
    expect(parseDuration('20')).toBe(20);
  });

  it('refuses what it cannot read', () => {
    for (const text of ['', 'soon', '1.5h', '30m 1h', '1h 1h', 'h']) expect(parseDuration(text)).toBeUndefined();
  });
});
