import { arrayOf, boolean, integer, optional, string } from './schema.js';

export const MAX_LINE_QUANTITY = 99;

export const orderSchema = {
  customerId: string({ max: 40 }),
  items: arrayOf(
    {
      productId: string({ max: 40 }),
      quantity: integer({ min: 1, max: MAX_LINE_QUANTITY }),
    },
    { min: 1, max: 50 },
  ),
  couponCode: optional(string({ max: 24 })),
};

export const refundSchema = {
  reason: optional(string({ max: 200 })),
  restock: optional(boolean()),
};
