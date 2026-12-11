import { createBaseRepository } from './baseRepository.js';

// Coupons are keyed by their code (stored upper-case).
export function createCouponRepository(store) {
  return createBaseRepository(store, 'coupons', { keyField: 'code' });
}
