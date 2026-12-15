// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, placeOrder, startTestServer } from '../test/helpers/testServer.js';

let server;
const placed = [];
before(async () => {
  server = await startTestServer();
  const product = await createProduct(server.request, { sku: 'SRT-1', initialStock: 50 });
  for (let i = 0; i < 3; i += 1) {
    placed.push((await placeOrder(server.request, product.id)).id);
    server.clock.advance(60_000);
  }
});
after(() => server.close());

test('sort=oldest lists the oldest order first', async () => {
  const res = await server.request('GET', '/orders?sort=oldest');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((o) => o.id), placed);
});

test('newest first stays the default, and sort=newest says so explicitly', async () => {
  const newest = [...placed].reverse();
  assert.deepEqual((await server.request('GET', '/orders')).body.items.map((o) => o.id), newest);
  assert.deepEqual((await server.request('GET', '/orders?sort=newest')).body.items.map((o) => o.id), newest);
});

test('pages follow the chosen order', async () => {
  const res = await server.request('GET', '/orders?sort=oldest&limit=2&page=2');
  assert.deepEqual(res.body.items.map((o) => o.id), [placed[2]]);
});
