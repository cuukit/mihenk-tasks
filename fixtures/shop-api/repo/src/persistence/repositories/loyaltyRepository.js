import { createBaseRepository } from './baseRepository.js';

// One account per customer: { customerId, points, entries: [{ orderId, points }] }.
export function createLoyaltyRepository(store) {
  const base = createBaseRepository(store, 'loyalty', { keyField: 'customerId' });
  return {
    ...base,
    getOrEmpty(customerId) {
      return base.get(customerId) ?? { customerId, points: 0, entries: [] };
    },
  };
}
