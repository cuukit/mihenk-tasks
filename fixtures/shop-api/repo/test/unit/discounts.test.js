import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCouponUsable } from '../../src/pricing/discounts.js';

const now = new Date('2026-03-01T10:00:00.000Z');
const coupon = (overrides = {}) => ({
  code: 'TEST',
  type: 'percent',
  value: 10,
  minSubtotalCents: 0,
  maxRedemptions: null,
  timesRedeemed: 0,
  expiresAt: null,
  active: true,
  ...overrides,
});

function codeOf(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err.code;
  }
}

test('a plain coupon is usable', () => {
  assert.equal(codeOf(() => checkCouponUsable(coupon(), 1000, now)), null);
});

test('inactive, expired, exhausted and below-minimum coupons are refused', () => {
  assert.equal(codeOf(() => checkCouponUsable(coupon({ active: false }), 1000, now)), 'COUPON_INACTIVE');
  assert.equal(
    codeOf(() => checkCouponUsable(coupon({ expiresAt: '2026-03-01T09:59:59.000Z' }), 1000, now)),
    'COUPON_EXPIRED',
  );
  assert.equal(
    codeOf(() => checkCouponUsable(coupon({ maxRedemptions: 2, timesRedeemed: 2 }), 1000, now)),
    'COUPON_EXHAUSTED',
  );
  assert.equal(codeOf(() => checkCouponUsable(coupon({ minSubtotalCents: 1001 }), 1000, now)), 'COUPON_MIN_NOT_MET');
});

test('a coupon expiring later is usable', () => {
  assert.equal(codeOf(() => checkCouponUsable(coupon({ expiresAt: '2026-03-02T00:00:00.000Z' }), 1000, now)), null);
});
