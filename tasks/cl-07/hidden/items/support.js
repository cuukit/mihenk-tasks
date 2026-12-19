// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
// Shared by the item tests: a server with two categories and their products,
// and the one call every item needs (switching a category off or on).
import { createCategory, createCustomer, createProduct, startTestServer, STOREFRONT_KEY } from '../test/helpers/testServer.js';

export { STOREFRONT_KEY };

export async function start(options) {
  return startTestServer(options);
}

// Iced (two products, one with little stock) and Coffee (one product).
export async function catalog(server) {
  const iced = await createCategory(server.request, 'Iced');
  const coffee = await createCategory(server.request, 'Coffee');
  const coldBrew = await createProduct(server.request, { sku: 'ICE-1', name: 'Cold Brew', categoryId: iced.id, priceCents: 900, initialStock: 2 });
  const tonic = await createProduct(server.request, { sku: 'ICE-2', name: 'Espresso Tonic', categoryId: iced.id, priceCents: 700, initialStock: 30 });
  const kenya = await createProduct(server.request, { sku: 'COF-1', name: 'Kenya', categoryId: coffee.id, priceCents: 1600, initialStock: 30 });
  return { iced, coffee, coldBrew, tonic, kenya };
}

export async function setActive(server, categoryId, active) {
  const res = await server.request('PATCH', `/categories/${categoryId}`, { body: { active } });
  if (res.status !== 200) throw new Error(`PATCH /categories/${categoryId} failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

export const storefront = (server, method, path, options = {}) => server.request(method, path, { key: STOREFRONT_KEY, ...options });

export async function customer(server) {
  return createCustomer(server.request, { email: 'buyer@example.com' });
}
