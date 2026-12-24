/**
 * When an order leaves the warehouse. Orders placed on a working day before
 * the cut-off ship that day; everything else ships on the next working day.
 */

/** Hour of the day, warehouse time, after which orders ship the next working day. */
export const DISPATCH_CUTOFF_HOUR = 14;

/** Warehouse time is Eastern (ET): UTC-5. */
const WAREHOUSE_UTC_OFFSET_HOURS = -5;

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export type DispatchEstimate =
  /** `minutesLeft`: until the cut-off, for the countdown on the promise. */
  | { when: 'today'; minutesLeft: number }
  | { when: 'tomorrow' }
  | { when: 'later'; weekday: (typeof WEEKDAYS)[number] };

/** The warehouse's wall clock: a Date whose UTC fields read as warehouse local time. */
function warehouseTime(at: Date): Date {
  return new Date(at.getTime() + WAREHOUSE_UTC_OFFSET_HOURS * 3_600_000);
}

const isWorkingDay = (weekday: number) => weekday !== 0 && weekday !== 6;

export function estimateDispatch(at: Date): DispatchEstimate {
  const local = warehouseTime(at);
  const today = local.getUTCDay();
  const minutesIntoDay = local.getUTCHours() * 60 + local.getUTCMinutes();
  if (isWorkingDay(today) && minutesIntoDay < DISPATCH_CUTOFF_HOUR * 60) {
    return { when: 'today', minutesLeft: DISPATCH_CUTOFF_HOUR * 60 - minutesIntoDay };
  }

  let day = today;
  let daysAhead = 0;
  do {
    day = (day + 1) % 7;
    daysAhead += 1;
  } while (!isWorkingDay(day));
  return daysAhead === 1 ? { when: 'tomorrow' } : { when: 'later', weekday: WEEKDAYS[day] };
}

/** "3 hrs 5 mins", "1 hr", "40 mins". */
function countdown(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [];
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? 'hr' : 'hrs'}`);
  if (rest > 0) parts.push(`${rest} ${rest === 1 ? 'min' : 'mins'}`);
  return parts.join(' ');
}

/** The promise shown before buying (product page, checkout). */
export function dispatchPromise(at: Date): string {
  const estimate = estimateDispatch(at);
  switch (estimate.when) {
    case 'today':
      return `Order within ${countdown(estimate.minutesLeft)} and it ships today.`;
    case 'tomorrow':
      return 'Order now and it ships tomorrow.';
    case 'later':
      return `Order now and it ships ${estimate.weekday}.`;
  }
}

/** What the confirmation says about an order placed at `placedAt`. */
export function dispatchConfirmation(placedAt: Date): string {
  const estimate = estimateDispatch(placedAt);
  switch (estimate.when) {
    case 'today':
      return 'Your order ships today.';
    case 'tomorrow':
      return 'Your order ships tomorrow.';
    case 'later':
      return `Your order ships on ${estimate.weekday}.`;
  }
}
