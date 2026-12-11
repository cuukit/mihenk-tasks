import { MONTH_PATTERN } from '../../../shared/reports.ts';
import { ValidationError } from '../errors.ts';

// Report months are calendar months in UTC, like every time the desk shows.

export function currentMonth(): string {
  var now = new Date();
  return now.toISOString().slice(0, 7);
}

/** The month a report was asked for, or this month. */
export function readMonth(query: URLSearchParams): string {
  var month = query.get('month');
  if (month === null || month === '') return currentMonth();
  if (!MONTH_PATTERN.test(month)) throw new ValidationError({ month: 'Month must look like 2026-03.' });
  return month;
}

/** True when an ISO timestamp or a YYYY-MM-DD day falls in the month. */
export function inMonth(value: string, month: string): boolean {
  return value.slice(0, 7) === month;
}
