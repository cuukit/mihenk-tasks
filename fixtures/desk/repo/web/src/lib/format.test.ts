import { describe, expect, it } from 'vitest';
import { formatAgo, formatDateTime, formatDay, formatDuration, plural } from './format.ts';

describe('format', () => {
  it('shows dates in UTC', () => {
    expect(formatDateTime('2026-03-10T12:05:00.000Z')).toBe('10 Mar 2026, 12:05 UTC');
  });

  it('shortens durations', () => {
    expect(formatDuration(45 * 60_000)).toBe('45m');
    expect(formatDuration(3 * 3_600_000 + 20 * 60_000)).toBe('3h 20m');
    expect(formatDuration(52 * 3_600_000)).toBe('2d 4h');
  });

  it('pluralises', () => {
    expect(plural(1, 'ticket', 'tickets')).toBe('1 ticket');
    expect(plural(0, 'ticket', 'tickets')).toBe('0 tickets');
  });
});

describe('relative times', () => {
  const now = new Date('2026-03-10T12:00:00Z');

  it('says how long ago something happened', () => {
    expect(formatAgo('2026-03-10T11:59:40Z', now)).toBe('just now');
    expect(formatAgo('2026-03-10T11:59:00Z', now)).toBe('1 minute ago');
    expect(formatAgo('2026-03-10T09:00:00Z', now)).toBe('3 hours ago');
    expect(formatAgo('2026-03-08T12:00:00Z', now)).toBe('2 days ago');
  });

  it('shows a day without a time', () => {
    expect(formatDay('2026-03-09')).toBe('9 Mar 2026');
  });
});
