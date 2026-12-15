import { boolean, integer, optional, string } from './schema.js';

export const SKU_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,31}$/;

export const productSchema = {
  sku: string({ max: 32, pattern: SKU_PATTERN, message: 'must be 2-32 uppercase letters, digits or dashes' }),
  name: string({ max: 120 }),
  priceCents: integer({ min: 0, max: 10_000_000 }),
  active: optional(boolean()),
  initialStock: optional(integer({ min: 0, max: 1_000_000 })),
};

// sku and initialStock cannot be changed after creation.
export const productPatchSchema = {
  name: productSchema.name,
  priceCents: productSchema.priceCents,
  active: productSchema.active,
};

export const stockLevelSchema = {
  onHand: integer({ min: 0, max: 1_000_000 }),
};
