import { ConflictError, NotFoundError, ValidationError } from '../http/errors.js';
import { checkCouponUsable } from '../pricing/discounts.js';
import { paginate } from '../util/pagination.js';
import { compareStrings } from '../util/strings.js';
import { couponPreviewSchema, couponSchema, couponValueErrors } from '../validation/couponSchema.js';
import { validate } from '../validation/schema.js';

export function createCouponService({ repos, clock }) {
  function get(code) {
    const coupon = repos.coupons.get(String(code).toUpperCase());
    if (!coupon) throw new NotFoundError(`Coupon ${code} not found`);
    return coupon;
  }

  return {
    get,

    list(pagination) {
      const coupons = repos.coupons.list().sort((a, b) => compareStrings(a.code, b.code));
      return paginate(coupons, pagination);
    },

    create(input) {
      const data = validate(couponSchema, input);
      const valueErrors = couponValueErrors(data);
      if (valueErrors.length > 0) throw new ValidationError('Validation failed', valueErrors);
      const code = data.code.toUpperCase();
      if (repos.coupons.get(code)) {
        throw new ConflictError('COUPON_EXISTS', `Coupon ${code} already exists`);
      }
      return repos.coupons.insert({
        code,
        type: data.type,
        value: data.value,
        minSubtotalCents: data.minSubtotalCents ?? 0,
        maxRedemptions: data.maxRedemptions ?? null,
        expiresAt: data.expiresAt ?? null,
        active: data.active ?? true,
        timesRedeemed: 0,
        createdAt: clock.now().toISOString(),
      });
    },

    // What the storefront shows before checkout. Must agree with what
    // orderService charges.
    preview(code, input) {
      const { subtotalCents } = validate(couponPreviewSchema, input);
      const coupon = get(code);
      checkCouponUsable(coupon, subtotalCents, clock.now());
      let discountCents = 0;
      if (coupon.type === 'percent') {
        discountCents = Math.floor((subtotalCents * coupon.value) / 100);
      } else if (coupon.type === 'fixed') {
        discountCents = Math.min(coupon.value, subtotalCents);
      }
      return {
        code: coupon.code,
        subtotalCents,
        discountCents,
        totalCents: subtotalCents - discountCents,
      };
    },

    redeem(code) {
      const coupon = get(code);
      return repos.coupons.update(coupon.code, { timesRedeemed: coupon.timesRedeemed + 1 });
    },
  };
}
