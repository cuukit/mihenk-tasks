// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, placeOrder, startTestServer } from '../test/helpers/testServer.js';

let server;
let late;
let early;
let mid;
before(async () => {
  server = await startTestServer();
  const product = await createProduct(server.request, { sku: 'DAY-1', initialStock: 50 });
  server.clock.set('2026-03-01T23:30:00.000Z');
  late = await placeOrder(server.request, product.id);
  server.clock.set('2026-03-02T00:10:00.000Z');
  early = await placeOrder(server.request, product.id);
  server.clock.set('2026-03-04T12:00:00.000Z');
  mid = await placeOrder(server.request, product.id);
});
after(() => server.close());

const ids = (res) => res.body.items.map((o) => o.id).sort();

test('from and to keep orders of those UTC days, both ends included', async () => {
  const res = await server.request('GET', '/orders?from=2026-03-02&to=2026-03-04');
  assert.equal(res.status, 200);
  assert.deepEqual(ids(res), [early.id, mid.id].sort());
  assert.equal(res.body.total, 2);
});

test('from alone and to alone are open-ended', async () => {
  assert.deepEqual(ids(await server.request('GET', '/orders?from=2026-03-02')), [early.id, mid.id].sort());
  assert.deepEqual(ids(await server.request('GET', '/orders?to=2026-03-01')), [late.id]);
});

test('a single day', async () => {
  assert.deepEqual(ids(await server.request('GET', '/orders?from=2026-03-04&to=2026-03-04')), [mid.id]);
  assert.deepEqual(ids(await server.request('GET', '/orders?from=2026-03-03&to=2026-03-03')), []);
});

test('the date filter combines with the status filter', async () => {
  const res = await server.request('GET', '/orders?from=2026-03-02&status=pending');
  assert.deepEqual(ids(res), [early.id, mid.id].sort());
});
