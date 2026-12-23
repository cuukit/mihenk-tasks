/**
 * Dollar-based helpers from before shop-api moved to cents (v2). Still used by
 * the saved-items list, its analytics event and the order history; new code formats cents with
 * `formatMoney` from `utils/money`.
 */

/** 1234.5 → "$1,234.50". */
export function formatPrice(dollars: number): string {
  const [whole, fraction] = dollars.toFixed(2).split('.');
  return `$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${fraction}`;
}

/** Cents from the API → dollars for the helpers above. */
export function toDollars(cents: number): number {
  return cents / 100;
}
