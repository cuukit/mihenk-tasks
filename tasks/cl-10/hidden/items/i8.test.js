// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { parseCsv } from '../test/helpers/testServer.js';
import { createProduct, orderIn, returnItems, start } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('the export counts the units returned on each order, whatever their condition', async () => {
  const product = await createProduct(server.request, { sku: 'FIN-1', priceCents: 1000, initialStock: 20 });
  const kept = await orderIn(server, 'delivered', [{ productId: product.id, quantity: 1 }], 'kept@example.com');
  server.clock.advance(1000);
  const sentBack = await orderIn(server, 'delivered', [{ productId: product.id, quantity: 4 }], 'back@example.com');
  await returnItems(server, sentBack.id, { items: [{ productId: product.id, quantity: 1 }], condition: 'resellable' });
  await returnItems(server, sentBack.id, { items: [{ productId: product.id, quantity: 2 }], condition: 'damaged' });

  const res = await server.request('GET', '/exports/orders.csv');
  assert.equal(res.status, 200);
  const header = res.text.split('\r\n')[0].split(',');
  for (const column of ['order_id', 'created_at', 'status', 'customer_email', 'items', 'subtotal', 'total', 'returned_items']) {
    assert.ok(header.includes(column), `missing column ${column}`);
  }
  const rows = parseCsv(res.text);
  assert.deepEqual(rows.map((r) => r.order_id), [kept.id, sentBack.id]);
  assert.equal(rows[0].returned_items, '0');
  assert.equal(rows[1].returned_items, '3');
  // The existing columns are unchanged: items is what was bought.
  assert.equal(rows[1].items, '4');
  assert.equal(rows[1].status, 'delivered');
  assert.equal(rows[1].customer_email, 'back@example.com');
  assert.equal(rows[1].subtotal, '40.00');
});
