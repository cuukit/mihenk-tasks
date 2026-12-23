import { addDays } from '../../utils/dates';

/** Days a customer has to send something back, counted from the order date. */
export const RETURN_WINDOW_DAYS = 30;

/** The last day a return is accepted for an order placed at `placedAt` (ISO, UTC). */
export function returnByDate(placedAt: string): string {
  return addDays(placedAt, RETURN_WINDOW_DAYS);
}
