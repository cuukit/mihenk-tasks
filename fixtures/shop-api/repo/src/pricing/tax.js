import { percentOfCents } from './money.js';

// Tax applies to the discounted merchandise amount, not to shipping.
export function taxFor(taxableCents, taxRateBps) {
  return percentOfCents(taxableCents, taxRateBps);
}
