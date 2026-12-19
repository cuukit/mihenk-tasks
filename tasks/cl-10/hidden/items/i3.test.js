// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, history, orderIn, start } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

const count = (id, onHand) => server.request('PUT', `/products/${id}/stock`, { body: { onHand } });

test('a count that changes onHand is in the history with the reason count', async () => {
  const product = await createProduct(server.request, { sku: 'CNT-1', initialStock: 10 });
  assert.deepEqual(await history(server, product.id), []);
  assert.equal((await count(product.id, 7)).status, 200);
  server.clock.advance(60_000);
  assert.equal((await count(product.id, 12)).status, 200);
  const items = await history(server, product.id);
  assert.deepEqual(
    items.map((a) => ({ productId: a.productId, delta: a.delta, reason: a.reason, onHandAfter: a.onHandAfter, createdBy: a.createdBy })),
    [
      { productId: product.id, delta: -3, reason: 'count', onHandAfter: 7, createdBy: 'backoffice' },
      { productId: product.id, delta: 5, reason: 'count', onHandAfter: 12, createdBy: 'backoffice' },
    ],
  );
  assert.equal(items[0].createdAt, '2026-03-02T10:00:00.000Z');
  assert.equal(items[1].createdAt, '2026-03-02T10:01:00.000Z');
});

test('a count that matches onHand records nothing, and sales are not in the history', async () => {
  const product = await createProduct(server.request, { sku: 'CNT-2', initialStock: 6 });
  assert.equal((await count(product.id, 6)).status, 200);
  await orderIn(server, 'paid', [{ productId: product.id, quantity: 2 }]);
  assert.deepEqual(await history(server, product.id), []);
  assert.equal((await count(product.id, 3)).status, 200);
  assert.deepEqual(
    (await history(server, product.id)).map((a) => [a.delta, a.reason, a.onHandAfter]),
    [[-1, 'count', 3]],
  );
});
