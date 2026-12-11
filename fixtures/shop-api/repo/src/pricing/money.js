// All amounts are integer cents. Never use floats for money outside this file.

export function sumCents(values) {
  return values.reduce((total, value) => total + value, 0);
}

export function multiplyCents(cents, quantity) {
  return cents * quantity;
}

// Rounds half up. `bps` is basis points (1/100 of a percent).
export function percentOfCents(cents, bps) {
  return Math.round((cents * bps) / 10_000);
}

export function formatCents(cents, currency = 'USD') {
  const units = Math.floor(cents / 100);
  const rest = String(cents % 100).padStart(2, '0');
  return `${currency} ${units}.${rest}`;
}
