import { describe, expect, it } from 'vitest';
import { formatDate } from '../../utils/dates';
import { returnByDate } from './returns';

describe('returnByDate', () => {
  it('counts the return window from the order date', () => {
    expect(formatDate(returnByDate('2026-03-05T14:30:00.000Z'))).toBe('Apr 4, 2026');
  });

  it('crosses month and year ends', () => {
    expect(formatDate(returnByDate('2025-12-20T09:00:00.000Z'))).toBe('Jan 19, 2026');
    expect(formatDate(returnByDate('2026-01-31T09:00:00.000Z'))).toBe('Mar 2, 2026');
  });
});
