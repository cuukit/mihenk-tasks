import { UnprocessableError } from '../http/errors.js';
import { isPast } from '../util/dates.js';

// Whether a coupon may be used at all for this subtotal. Throws a 422 that
// names the reason; returns nothing when the coupon is usable.
export function checkCouponUsable(coupon, subtotalCents, now) {
  if (!coupon.active) {
    throw new UnprocessableError('COUPON_INACTIVE', `Coupon ${coupon.code} is not active`);
  }
  if (coupon.expiresAt && isPast(coupon.expiresAt, now)) {
    throw new UnprocessableError('COUPON_EXPIRED', `Coupon ${coupon.code} has expired`);
  }
  if (coupon.maxRedemptions != null && coupon.timesRedeemed >= coupon.maxRedemptions) {
    throw new UnprocessableError('COUPON_EXHAUSTED', `Coupon ${coupon.code} has been fully redeemed`);
  }
  if (subtotalCents < coupon.minSubtotalCents) {
    throw new UnprocessableError(
      'COUPON_MIN_NOT_MET',
      `Coupon ${coupon.code} needs a subtotal of at least ${coupon.minSubtotalCents} cents`,
    );
  }
}
