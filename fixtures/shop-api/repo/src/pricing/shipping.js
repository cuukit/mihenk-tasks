export function shippingFor(merchandiseCents, { shippingFlatCents, freeShippingOverCents }) {
  if (merchandiseCents >= freeShippingOverCents) return 0;
  return shippingFlatCents;
}
