import { describe, expect, it } from 'vitest';
import { computeSlaDueAt, slaState } from './sla.ts';

describe('computeSlaDueAt', () => {
  it('adds the priority target to the creation time', () => {
    expect(computeSlaDueAt('2026-03-10T12:00:00.000Z', 'urgent')).toBe('2026-03-10T16:00:00.000Z');
    expect(computeSlaDueAt('2026-03-10T12:00:00.000Z', 'low')).toBe('2026-03-13T12:00:00.000Z');
  });
});

describe('slaState', () => {
  const due = '2026-03-10T16:00:00.000Z';

  it('is on track well before the target', () => {
    expect(slaState({ slaDueAt: due, resolvedAt: null }, new Date('2026-03-10T13:00:00Z'))).toBe('on_track');
  });

  it('is due soon in the last hour', () => {
    expect(slaState({ slaDueAt: due, resolvedAt: null }, new Date('2026-03-10T15:30:00Z'))).toBe('due_soon');
  });

  it('is breached after the target', () => {
    expect(slaState({ slaDueAt: due, resolvedAt: null }, new Date('2026-03-10T16:00:01Z'))).toBe('breached');
  });

  it('is decided by the resolution time once resolved', () => {
    const late = new Date('2026-03-12T00:00:00Z');
    expect(slaState({ slaDueAt: due, resolvedAt: '2026-03-10T15:59:00.000Z' }, late)).toBe('met');
    expect(slaState({ slaDueAt: due, resolvedAt: '2026-03-10T16:01:00.000Z' }, late)).toBe('breached');
  });
});
