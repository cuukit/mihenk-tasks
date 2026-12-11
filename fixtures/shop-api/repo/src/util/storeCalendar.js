import { ValidationError } from '../http/errors.js';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Minutes the time zone is ahead of UTC at `date` (negative west of UTC).
export function offsetMinutes(timeZone, date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / MINUTE_MS);
}

export function isDay(value) {
  return typeof value === 'string' && DAY_PATTERN.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function nextDay(day) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
}

// Inclusive list of days from `from` to `to`.
export function daysBetween(from, to) {
  const days = [];
  for (let day = from; day <= to; day = nextDay(day)) days.push(day);
  return days;
}

// Reads `from` and `to` (YYYY-MM-DD) from a query. Both default to `fallback`.
export function parseDayRange(query, fallback, { maxDays = 92 } = {}) {
  const from = query.from ?? fallback;
  const to = query.to ?? fallback;
  const details = [];
  if (!isDay(from)) details.push({ field: 'from', message: 'must be a date (YYYY-MM-DD)' });
  if (!isDay(to)) details.push({ field: 'to', message: 'must be a date (YYYY-MM-DD)' });
  if (details.length === 0 && from > to) details.push({ field: 'from', message: 'must not be after to' });
  if (details.length === 0 && daysBetween(from, to).length > maxDays) {
    details.push({ field: 'to', message: `must be at most ${maxDays} days after from` });
  }
  if (details.length > 0) throw new ValidationError('Invalid date range', details);
  return { from, to };
}

// The shop's calendar: which store day an instant falls on, and which
// instants a store day spans.
export function createStoreCalendar({ timeZone, clock }) {
  const offsetMs = offsetMinutes(timeZone, clock.now()) * MINUTE_MS;

  function dayOf(date) {
    return new Date(new Date(date).getTime() + offsetMs).toISOString().slice(0, 10);
  }

  function startOf(day) {
    return new Date(Date.parse(`${day}T00:00:00Z`) - offsetMs);
  }

  // [start, end) of the store day, as instants.
  function span(day) {
    return { start: startOf(day), end: startOf(nextDay(day)) };
  }

  return {
    timeZone,
    dayOf,
    span,
    today: () => dayOf(clock.now()),
    // Whether `date` falls within the store days `from` to `to`, inclusive.
    within(date, from, to) {
      const t = new Date(date).getTime();
      return t >= span(from).start.getTime() && t < span(to).end.getTime();
    },
  };
}
