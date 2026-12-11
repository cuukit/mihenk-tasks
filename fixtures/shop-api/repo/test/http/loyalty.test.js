import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createCustomer, createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

// Small thresholds so a few orders reach a tier.
const tiers = [
  { name: 'silver', minPoints: 50, perks: { freeShippingOverCents: 4000 } },
  { name: 'gold', minPoints: 100, perks: { freeShippingOverCents: 2500 } },
];

let server;
let beans;
let emailSeq = 0;

before(async () => {
  server = await startTestServer({ config: { loyalty: { tiers } } });
  const cat = await createCategory(server.request);
  beans = await createProduct(server.request, { sku: 'B-1', name: 'Beans', priceCents: 1000, initialStock: 500, categoryId: cat.id });
  await server.request('POST', '/coupons', { body: { code: 'HALF', type: 'percent', value: 50 } });
});
after(() => server.close());

const newCustomer = () => createCustomer(server.request, { email: `member${(emailSeq += 1)}@example.com` });

async function order(customer, quantity, extra = {}) {
  const res = await server.request('POST', '/orders', {
    key: STOREFRONT_KEY,
    body: { customerId: customer.id, items: [{ productId: beans.id, quantity }], ...extra },
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body;
}

async function paid(customer, quantity, extra) {
  const placed = await order(customer, quantity, extra);
  return (await server.request('POST', `/orders/${placed.id}/pay`, { key: STOREFRONT_KEY })).body;
}

const account = async (customer) => (await server.request('GET', `/customers/${customer.id}/loyalty`, { key: STOREFRONT_KEY })).body;

test('a new customer has no points and the usual free-shipping threshold', async () => {
  const customer = await newCustomer();
  assert.deepEqual(await account(customer), { customerId: customer.id, points: 0, tier: null, freeShippingOverCents: 5000 });
  assert.equal((await server.request('GET', '/customers/cus_999999/loyalty')).status, 404);
});

test('paid orders earn a point per whole dollar of merchandise after the discount', async () => {
  const customer = await newCustomer();
  await order(customer, 3);
  assert.equal((await account(customer)).points, 0);
  await paid(customer, 3);
  assert.equal((await account(customer)).points, 30);
  await paid(customer, 3, { couponCode: 'HALF' });
  assert.equal((await account(customer)).points, 45);
});

test('a refund takes back the points the order earned', async () => {
  const customer = await newCustomer();
  await paid(customer, 1);
  const refunded = await paid(customer, 3);
  assert.equal((await account(customer)).points, 40);
  await server.request('POST', `/orders/${refunded.id}/refund`);
  assert.deepEqual(await account(customer), { customerId: customer.id, points: 10, tier: null, freeShippingOverCents: 5000 });
});

test('tiers follow the balance', async () => {
  const customer = await newCustomer();
  await paid(customer, 5);
  assert.equal((await account(customer)).tier, 'silver');
  await paid(customer, 5);
  const gold = await account(customer);
  assert.equal(gold.tier, 'gold');
  assert.equal(gold.points, 100);
  assert.equal(gold.freeShippingOverCents, 2500);
});

test('gold members ship free from the lower threshold', async () => {
  const customer = await newCustomer();
  await paid(customer, 10);
  const small = await order(customer, 3);
  assert.equal(small.shippingCents, 0);
  const quote = await server.request('POST', '/cart/quote', {
    key: STOREFRONT_KEY,
    body: { customerId: customer.id, items: [{ productId: beans.id, quantity: 2 }] },
  });
  assert.equal(quote.body.shippingCents, 499);
});
