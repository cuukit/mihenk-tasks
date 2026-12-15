import { arrayOf, integer, nullable, string } from './schema.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const orderSchema = {
  customerEmail: string({ max: 254, pattern: EMAIL_PATTERN, message: 'must be an email address' }),
  items: arrayOf(
    {
      productId: string({ max: 40 }),
      quantity: integer({ min: 1, max: 99 }),
    },
    { min: 1, max: 50 },
  ),
};

export const paymentSchema = {
  paymentRef: string({ max: 64 }),
};

export const shipmentSchema = {
  trackingNumber: string({ max: 64 }),
};

export const noteSchema = {
  internalNote: nullable(string({ min: 0, max: 500 })),
};
