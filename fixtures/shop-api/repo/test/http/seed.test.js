import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestServer } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer({ seed: true });
});
after(() => server.close());

test('the seed loads a browsable catalog', async () => {
  const products = await server.request('GET', '/products?limit=100');
  assert.equal(products.body.total, 12);
  const coffee = await server.request('GET', '/products?category=coffee');
  assert.equal(coffee.body.total, 5);
});

test('seed coupons are usable', async () => {
  const res = await server.request('POST', '/coupons/WELCOME10/preview', { body: { subtotalCents: 2000 } });
  assert.equal(res.body.discountCents, 200);
});
