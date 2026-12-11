import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createCustomer, createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
let order;

before(async () => {
  server = await startTestServer();
  const cat = await createCategory(server.request);
  const customer = await createCustomer(server.request, { name: 'Ada Byron', email: 'ada@example.com' });
  const beans = await createProduct(server.request, { sku: 'B-1', name: 'Ethiopia Guji 250g', priceCents: 1450, categoryId: cat.id });
  const filters = await createProduct(server.request, { sku: 'F-1', name: 'Paper Filters x100', priceCents: 650, categoryId: cat.id });
  server.clock.set('2026-03-02T03:15:00.000Z');
  order = (
    await server.request('POST', '/orders', {
      key: STOREFRONT_KEY,
      body: {
        customerId: customer.id,
        items: [
          { productId: beans.id, quantity: 2 },
          { productId: filters.id, quantity: 1 },
        ],
      },
    })
  ).body;
});
after(() => server.close());

test('the receipt is plain text in store time', async () => {
  const res = await server.request('GET', `/orders/${order.id}/receipt`, { key: STOREFRONT_KEY });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/plain/);
  assert.equal(
    res.text,
    [
      `Order ${order.id}`,
      'Placed Mar 1, 2026, 10:15 PM',
      '',
      '2 x Ethiopia Guji 250g             USD 29.00',
      '1 x Paper Filters x100              USD 6.50',
      '',
      'Subtotal                           USD 35.50',
      'Shipping                            USD 4.99',
      'Tax                                 USD 2.84',
      'Total                              USD 43.33',
      '',
    ].join('\n'),
  );
});

test('the first back office summary formats every amount', async () => {
  const res = await server.request('GET', `/v1/orders/${order.id}/summary`);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    order: order.id,
    customer: 'Ada Byron',
    status: 'pending',
    placedAt: '2026-03-02T03:15:00.000Z',
    lines: ['2 x Ethiopia Guji 250g @ USD 14.50 = USD 29.00', '1 x Paper Filters x100 @ USD 6.50 = USD 6.50'],
    subtotal: 'USD 35.50',
    discount: 'USD 0.00',
    shipping: 'USD 4.99',
    tax: 'USD 2.84',
    total: 'USD 43.33',
    refunded: null,
  });
  assert.equal((await server.request('GET', `/v1/orders/${order.id}/summary`, { key: STOREFRONT_KEY })).status, 403);
  assert.equal((await server.request('GET', '/v1/orders/ord_999999/summary')).status, 404);
});
