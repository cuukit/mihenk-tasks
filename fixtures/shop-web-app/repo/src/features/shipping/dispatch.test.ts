import { describe, expect, it } from 'vitest';
import { dispatchConfirmation, dispatchPromise, estimateDispatch } from './dispatch';

const at = (iso: string) => new Date(iso);

describe('estimateDispatch', () => {
  it('ships the same day before the cut-off on a working day', () => {
    // Thursday 9:30 AM in the warehouse.
    expect(estimateDispatch(at('2026-03-05T14:30:00.000Z'))).toEqual({ when: 'today', minutesLeft: 270 });
  });

  it('ships the next working day after the cut-off', () => {
    // Thursday 2:30 PM in the warehouse.
    expect(estimateDispatch(at('2026-03-05T19:30:00.000Z'))).toEqual({ when: 'tomorrow' });
    // Thursday 10 PM in the warehouse, already Friday in UTC.
    expect(estimateDispatch(at('2026-03-06T03:00:00.000Z'))).toEqual({ when: 'tomorrow' });
  });

  it('skips the weekend', () => {
    // Friday 4 PM in the warehouse.
    expect(estimateDispatch(at('2026-01-16T21:00:00.000Z'))).toEqual({ when: 'later', weekday: 'Monday' });
    // Saturday noon.
    expect(estimateDispatch(at('2026-01-17T17:00:00.000Z'))).toEqual({ when: 'later', weekday: 'Monday' });
    // Sunday noon: Monday is tomorrow.
    expect(estimateDispatch(at('2026-01-18T17:00:00.000Z'))).toEqual({ when: 'tomorrow' });
  });
});

describe('messages', () => {
  it('words the promise before buying', () => {
    expect(dispatchPromise(at('2026-02-10T15:00:00.000Z'))).toBe('Order within 4 hrs and it ships today.');
    // 1:20 PM, 1 PM and 12:59 PM in the warehouse.
    expect(dispatchPromise(at('2026-02-10T18:20:00.000Z'))).toBe('Order within 40 mins and it ships today.');
    expect(dispatchPromise(at('2026-02-10T18:00:00.000Z'))).toBe('Order within 1 hr and it ships today.');
    expect(dispatchPromise(at('2026-02-10T17:59:00.000Z'))).toBe('Order within 1 hr 1 min and it ships today.');
    expect(dispatchPromise(at('2026-02-10T20:00:00.000Z'))).toBe('Order now and it ships tomorrow.');
    expect(dispatchPromise(at('2026-02-13T20:00:00.000Z'))).toBe('Order now and it ships Monday.');
  });

  it('words the confirmation', () => {
    expect(dispatchConfirmation(at('2026-02-10T15:00:00.000Z'))).toBe('Your order ships today.');
    expect(dispatchConfirmation(at('2026-02-13T20:00:00.000Z'))).toBe('Your order ships on Monday.');
  });
});
