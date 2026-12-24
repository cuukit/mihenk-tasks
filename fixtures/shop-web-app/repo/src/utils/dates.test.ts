import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, formatDate, formatDateTime } from './dates';

describe('dates', () => {
  it('formats in the store time zone', () => {
    expect(formatDate('2026-03-05T23:30:00.000Z')).toBe('Mar 5, 2026');
    expect(formatDate('2026-03-05T23:30:00.000Z', 'en-US', 'Asia/Tokyo')).toBe('Mar 6, 2026');
  });

  it('formats date and time', () => {
    expect(formatDateTime('2026-03-05T14:30:00.000Z').replace(/\s/g, ' ')).toBe('Mar 5, 2026, 2:30 PM');
  });

  it('adds whole days', () => {
    expect(addDays('2026-02-27T10:00:00.000Z', 2)).toBe('2026-03-01T10:00:00.000Z');
  });

  it('counts whole days', () => {
    expect(daysBetween('2026-03-01T00:00:00.000Z', new Date('2026-03-05T12:00:00.000Z'))).toBe(4);
  });
});
