// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, placeOrder, startTestServer } from '../test/helpers/testServer.js';

let server;
let onlyA;
let onlyB;
let both;
before(async () => {
  server = await startTestServer();
  const a = await createProduct(server.request, { sku: 'MUG-01', name: 'Mug', initialStock: 50 });
  const b = await createProduct(server.request, { sku: 'TEA-02', name: 'Tea', initialStock: 50 });
  onlyA = await placeOrder(server.request, a.id);
  server.clock.advance(1000);
  onlyB = await placeOrder(server.request, b.id, 2);
  server.clock.advance(1000);
  both = await placeOrder(server.request, a.id, 1, {
    items: [
      { productId: a.id, quantity: 1 },
      { productId: b.id, quantity: 3 },
    ],
  });
});
after(() => server.close());

const ids = (res) => res.body.items.map((o) => o.id).sort();

test('sku keeps the orders that contain that product', async () => {
  const res = await server.request('GET', '/orders?sku=TEA-02');
  assert.equal(res.status, 200);
  assert.deepEqual(ids(res), [onlyB.id, both.id].sort());
  assert.equal(res.body.total, 2);
});

test('an sku no order contains gives an empty page', async () => {
  const res = await server.request('GET', '/orders?sku=NOPE-9');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items, []);
});

test('sku combines with the other filters', async () => {
  const res = await server.request('GET', '/orders?sku=MUG-01&customerEmail=ada@example.com');
  assert.deepEqual(ids(res), [onlyA.id, both.id].sort());
});
