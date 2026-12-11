// Tier perks are expressed as overrides of the shop's pricing settings
// (config.pricing), for example a lower free-shipping threshold.

const PRICING_KEYS = ['shippingFlatCents', 'freeShippingOverCents'];

export function perkErrors(perks) {
  const errors = [];
  for (const [key, value] of Object.entries(perks ?? {})) {
    if (!PRICING_KEYS.includes(key)) errors.push(`unknown perk "${key}"`);
    else if (!Number.isInteger(value) || value < 0) errors.push(`perk "${key}" must be a whole number of cents`);
  }
  return errors;
}

// Returns the pricing settings with the perks applied.
export function applyPerks(pricing, perks) {
  if (!perks) return pricing;
  for (const key of PRICING_KEYS) {
    if (perks[key] !== undefined) pricing[key] = perks[key];
  }
  return pricing;
}
