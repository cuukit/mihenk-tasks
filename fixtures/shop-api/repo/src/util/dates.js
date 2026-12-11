const DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

export function isPast(isoString, now) {
  return new Date(isoString).getTime() <= now.getTime();
}

export function toIso(date) {
  return date.toISOString();
}
