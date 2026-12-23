export const DEFAULT_TIME_ZONE = 'UTC';

/** "Sep 1, 2026" for en-US. Dates are shown in the store's time zone, not the browser's. */
export function formatDate(iso: string, locale = 'en-US', timeZone = DEFAULT_TIME_ZONE): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone }).format(new Date(iso));
}

/** "Sep 1, 2026, 9:00 AM" for en-US. */
export function formatDateTime(iso: string, locale = 'en-US', timeZone = DEFAULT_TIME_ZONE): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(iso));
}

/** Whole days between two instants, rounded down. */
export function daysBetween(fromIso: string, to: Date): number {
  const ms = to.getTime() - new Date(fromIso).getTime();
  return Math.floor(ms / 86_400_000);
}

/** The instant `days` whole days after `iso`, as ISO. */
export function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * 86_400_000).toISOString();
}
