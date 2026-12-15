// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, parseCsv, placeOrder, startTestServer } from '../test/helpers/testServer.js';

let server;
let first;
let second;
let third;
before(async () => {
  server = await startTestServer();
  const product = await createProduct(server.request, { sku: 'CSV-1', initialStock: 50 });
  server.clock.set('2026-02-28T22:00:00.000Z');
  first = await placeOrder(server.request, product.id);
  server.clock.set('2026-03-01T08:00:00.000Z');
  second = await placeOrder(server.request, product.id);
  server.clock.set('2026-03-01T23:59:00.000Z');
  third = await placeOrder(server.request, product.id);
});
after(() => server.close());

const ids = (res) => parseCsv(res.text).map((row) => row.order_id);

test('the finance export takes from and to, whole UTC days, both included', async () => {
  const res = await server.request('GET', '/exports/orders.csv?from=2026-03-01&to=2026-03-01');
  assert.equal(res.status, 200);
  assert.deepEqual(ids(res), [second.id, third.id]);
});

test('either end may be left open, and the export stays oldest first', async () => {
  assert.deepEqual(ids(await server.request('GET', '/exports/orders.csv?to=2026-02-28')), [first.id]);
  assert.deepEqual(ids(await server.request('GET', '/exports/orders.csv?from=2026-02-28')), [first.id, second.id, third.id]);
});

test('an invalid date is refused on the export too', async () => {
  const res = await server.request('GET', '/exports/orders.csv?from=2026-13-01');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  assert.ok(res.body.error.details.some((d) => d.field === 'from'));
});
