import { multiplyCents, sumCents } from './money.js';
import { shippingFor } from './shipping.js';
import { taxFor } from './tax.js';

export function lineTotalCents(line) {
  return multiplyCents(line.unitPriceCents, line.quantity);
}

export function subtotalFor(lines) {
  return sumCents(lines.map(lineTotalCents));
}

// The order of operations matters and is relied on by finance:
// subtotal -> discount -> shipping (on the discounted amount) -> tax.
export function computeTotals({ lines, discountCents = 0 }, pricing) {
  const subtotalCents = subtotalFor(lines);
  const merchandiseCents = subtotalCents - discountCents;
  const shippingCents = shippingFor(merchandiseCents, pricing);
  const taxCents = taxFor(merchandiseCents, pricing.taxRateBps);
  return {
    subtotalCents,
    discountCents,
    shippingCents,
    taxCents,
    totalCents: merchandiseCents + shippingCents + taxCents,
  };
}
