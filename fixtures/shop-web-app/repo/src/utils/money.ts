export const DEFAULT_LOCALE = 'en-US';
export const DEFAULT_CURRENCY = 'USD';

const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(locale: string, currency: string) {
  const key = `${locale}|${currency}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: 'currency', currency });
    formatters.set(key, formatter);
  }
  return formatter;
}

/** Formats an amount in cents, e.g. 123456 → "$1,234.56" for en-US. */
export function formatMoney(cents: number, locale = DEFAULT_LOCALE, currency = DEFAULT_CURRENCY): string {
  return formatterFor(locale, currency).format(cents / 100);
}

/**
 * Parses what a person typed into a price field ("12", "12.5", "$1,299.00")
 * into cents. Returns null when it is not a non-negative amount with at most
 * two decimals. Only the dot is accepted as the decimal separator.
 */
export function parseMoneyInput(input: string): number | null {
  const cleaned = input.trim().replace(/^\$/, '').replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** Cents → the plain string a price input shows, e.g. 1250 → "12.50". */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
