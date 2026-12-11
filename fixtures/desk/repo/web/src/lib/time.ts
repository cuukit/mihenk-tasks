import { BILLING_INCREMENT_MINUTES } from '../../../shared/billing.ts';

// en-CA writes days as YYYY-MM-DD, the format of a date input.
const ISO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC' });

/** Today as YYYY-MM-DD, the default day for new time entries. */
export function todayIso(): string {
  return ISO_DAY.format();
}

/** What the logged time is billed as. */
export function billableOf(totalMinutes: number): number {
  return Math.ceil(totalMinutes / BILLING_INCREMENT_MINUTES) * BILLING_INCREMENT_MINUTES;
}
