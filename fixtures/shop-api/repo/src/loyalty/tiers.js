// `tiers` comes from config.loyalty.tiers: [{ name, minPoints, perks }].
// The highest tier whose minimum the balance reaches wins; below every
// minimum a customer has no tier.
export function tierFor(points, tiers) {
  let best = null;
  for (const tier of tiers) {
    if (points >= tier.minPoints && (best === null || tier.minPoints > best.minPoints)) best = tier;
  }
  return best;
}

// Points a paid order earns: one per whole dollar of merchandise after the
// discount. Shipping and tax earn nothing.
export function pointsFor(order) {
  return Math.max(0, Math.floor((order.subtotalCents - order.discountCents) / 100));
}
