// Money is integer cents everywhere inside the API. This is the one place that
// turns cents into the decimal text people read (exports, receipts).
export function decimal(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

// Basis points: 800 = 8%. Half-up rounding to the cent.
export function percentOf(cents, bps) {
  return Math.round((cents * bps) / 10_000);
}
