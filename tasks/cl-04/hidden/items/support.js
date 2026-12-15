// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
// Shared by the item tests: a server, a coupon, and a real change that any
// delivered field of the PATCH endpoint accepts.
import { createCategory, createCustomer, createProduct, startTestServer, STOREFRONT_KEY } from '../test/helpers/testServer.js';

export { STOREFRONT_KEY };

export async function start() {
  return startTestServer();
}

export async function createCoupon(server, body) {
  const res = await server.request('POST', '/coupons', {
    body: { type: 'percent', value: 10, expiresAt: '2026-12-31T23:59:59.000Z', maxRedemptions: 100, ...body },
  });
  if (res.status !== 201) throw new Error(`createCoupon failed: ${JSON.stringify(res.body)}`);
  return res.body;
}

export const patch = (server, code, body, key) =>
  server.request('PATCH', `/coupons/${code}`, key ? { body, key } : { body });

// Each body really changes a coupon made by createCoupon (active, expiring at
// the end of 2026, at most 100 redemptions), so any of them will do.
const CHANGES = [{ active: false }, { expiresAt: '2027-01-31T23:59:59.000Z' }, { maxRedemptions: 50 }];

export async function anyPatch(server, code) {
  for (const body of CHANGES) {
    const res = await patch(server, code, body);
    if (res.status === 200) return { res, body };
  }
  throw new Error('no field of PATCH /coupons/:code was accepted');
}

export const preview = (server, code, subtotalCents = 5000) =>
  server.request('POST', `/coupons/${code}/preview`, { key: STOREFRONT_KEY, body: { subtotalCents } });

// Redeems a coupon `times` times the way customers do: by placing orders with it.
export async function redeem(server, code, times) {
  const category = await createCategory(server.request);
  const product = await createProduct(server.request, { sku: 'RDM-1', categoryId: category.id, initialStock: 50 });
  const customer = await createCustomer(server.request, { email: 'redeemer@example.com' });
  for (let i = 0; i < times; i += 1) {
    const res = await server.request('POST', '/orders', {
      key: STOREFRONT_KEY,
      body: { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }], couponCode: code },
    });
    if (res.status !== 201) throw new Error(`redeem failed: ${JSON.stringify(res.body)}`);
  }
}
