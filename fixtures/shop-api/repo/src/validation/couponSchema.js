import { integer, isoDateTime, nullable, oneOf, optional, string, boolean } from './schema.js';

export const COUPON_TYPES = ['percent', 'fixed'];

export const couponSchema = {
  code: string({ max: 24, pattern: /^[A-Za-z0-9_-]+$/, message: 'must contain only letters, digits, - and _' }),
  type: oneOf(COUPON_TYPES),
  value: integer({ min: 1 }),
  minSubtotalCents: optional(integer({ min: 0 })),
  maxRedemptions: optional(nullable(integer({ min: 1 }))),
  expiresAt: optional(nullable(isoDateTime())),
  active: optional(boolean()),
};

// The schema cannot express "percent values are 1-100", so the service checks it.
export function couponValueErrors(coupon) {
  if (coupon.type === 'percent' && coupon.value > 100) {
    return [{ field: 'value', message: 'must be at most 100 for percent coupons' }];
  }
  return [];
}

export const couponPreviewSchema = {
  subtotalCents: integer({ min: 0 }),
};
