import { percentOf } from '../util/money.js';

export function lineTotalCents(line) {
  return line.unitPriceCents * line.quantity;
}

// Tax is charged on merchandise only, not on shipping.
export function computeTotals(lines, pricing) {
  const subtotalCents = lines.reduce((sum, line) => sum + lineTotalCents(line), 0);
  const shippingCents = subtotalCents >= pricing.freeShippingOverCents ? 0 : pricing.shippingFlatCents;
  const taxCents = percentOf(subtotalCents, pricing.taxRateBps);
  return { subtotalCents, shippingCents, taxCents, totalCents: subtotalCents + shippingCents + taxCents };
}
