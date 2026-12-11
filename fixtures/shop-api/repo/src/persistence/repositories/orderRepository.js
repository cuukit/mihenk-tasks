import { createBaseRepository } from './baseRepository.js';

export function createOrderRepository(store) {
  const base = createBaseRepository(store, 'orders', { idPrefix: 'ord' });
  return {
    ...base,
    listByCustomer(customerId) {
      return base.list().filter((o) => o.customerId === customerId);
    },
  };
}
