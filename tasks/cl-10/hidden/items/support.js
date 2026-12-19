// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
// Shared by the item tests: a server, products, and orders taken through
// the lifecycle with the endpoints the base already has.
import { createProduct, placeOrder, startTestServer, STOREFRONT_KEY } from '../test/helpers/testServer.js';

export { createProduct, placeOrder, STOREFRONT_KEY };

export async function start() {
  return startTestServer();
}

export async function stock(server, productId) {
  return (await server.request('GET', `/products/${productId}/stock`)).body;
}

export async function history(server, productId) {
  const res = await server.request('GET', `/products/${productId}/stock/adjustments`);
  if (res.status !== 200) throw new Error(`history failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.items;
}

export const adjust = (server, productId, body, key) =>
  server.request('POST', `/products/${productId}/stock/adjustments`, key ? { body, key } : { body });

export const returnItems = (server, orderId, body, key) =>
  server.request('POST', `/orders/${orderId}/returns`, key ? { body, key } : { body });

async function step(server, path, body, key) {
  const res = await server.request('POST', path, { body, ...(key ? { key } : {}) });
  if (res.status !== 200) throw new Error(`${path} failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

// Places an order and moves it on to `status` (pending, paid, shipped or delivered).
export async function orderIn(server, status, items, email = 'ada@example.com') {
  const res = await server.request('POST', '/orders', { key: STOREFRONT_KEY, body: { customerEmail: email, items } });
  if (res.status !== 201) throw new Error(`placing an order failed: ${JSON.stringify(res.body)}`);
  let order = res.body;
  const path = ['paid', 'shipped', 'delivered'];
  const steps = path.slice(0, path.indexOf(status) + 1);
  for (const next of steps) {
    if (next === 'paid') order = await step(server, `/orders/${order.id}/pay`, { paymentRef: 'ch_1' }, STOREFRONT_KEY);
    if (next === 'shipped') order = await step(server, `/orders/${order.id}/ship`, { trackingNumber: 'TRK-1' });
    if (next === 'delivered') order = await step(server, `/orders/${order.id}/deliver`, undefined);
  }
  return order;
}
