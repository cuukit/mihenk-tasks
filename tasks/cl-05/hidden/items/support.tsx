// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
// Shared by the item tests: the admin orders page over a few known orders.
import { createMemoryClient } from '../src/api/memoryClient';
import type { Order } from '../src/api/types';
import { FIXED_NOW, makeOrder } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

const customer = makeOrder().customer;

// FIXED_NOW is 2026-03-05T14:30Z.
export function orders(): Order[] {
  return [
    makeOrder({ id: 'a', number: '100501', placedAt: '2026-03-05T09:00:00.000Z' }),
    makeOrder({
      id: 'b',
      number: '100502',
      placedAt: '2026-03-01T08:00:00.000Z',
      customer: { ...customer, fullName: 'Grace Hopper', country: 'GB' },
    }),
    makeOrder({
      id: 'c',
      number: '100503',
      status: 'shipped',
      placedAt: '2026-02-20T08:00:00.000Z',
      customer: { ...customer, fullName: 'Alan Turing', country: 'DE' },
    }),
    makeOrder({ id: 'd', number: '100504', status: 'delivered', placedAt: '2026-02-10T08:00:00.000Z' }),
  ];
}

export function setup(path = '/admin/orders', list: Order[] = orders()) {
  const api = createMemoryClient({ now: () => FIXED_NOW, orders: list });
  return renderApp(path, { api });
}
