import { describe, expect, it } from 'vitest';
import { canTransition, isDone, TRANSITIONS } from './status.ts';

describe('status workflow', () => {
  it('lets open work move anywhere', () => {
    expect(TRANSITIONS.open).toEqual(['in_progress', 'resolved', 'closed']);
    expect(canTransition('in_progress', 'open')).toBe(true);
  });

  it('lets a resolved ticket be reopened or closed', () => {
    expect(canTransition('resolved', 'open')).toBe(true);
    expect(canTransition('resolved', 'closed')).toBe(true);
    expect(canTransition('resolved', 'in_progress')).toBe(false);
  });

  it('lets a closed ticket only be reopened', () => {
    expect(canTransition('closed', 'open')).toBe(true);
    expect(canTransition('closed', 'resolved')).toBe(false);
    expect(canTransition('closed', 'in_progress')).toBe(false);
  });

  it('always allows staying put', () => {
    expect(canTransition('closed', 'closed')).toBe(true);
  });

  it('counts resolved and closed as done', () => {
    expect(['open', 'in_progress', 'resolved', 'closed'].filter((s) => isDone(s as 'open'))).toEqual(['resolved', 'closed']);
  });
});
