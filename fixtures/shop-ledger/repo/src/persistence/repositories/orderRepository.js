import { createBaseRepository } from './baseRepository.js';

export function createOrderRepository(store) {
  const base = createBaseRepository(store, 'orders', { idPrefix: 'ord' });
  return {
    ...base,
    listByEmail(email) {
      return base.list().filter((o) => o.customerEmail === email);
    },
  };
}
