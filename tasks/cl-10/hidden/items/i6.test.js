// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, orderIn, returnItems, start } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

const back = (productId, quantity, condition = 'damaged') => ({ items: [{ productId, quantity }], condition });

test('a product cannot come back more often than it was bought, over all returns', async () => {
  const product = await createProduct(server.request, { sku: 'QTY-1', initialStock: 10 });
  const other = await createProduct(server.request, { sku: 'QTY-2', initialStock: 10 });
  const order = await orderIn(server, 'delivered', [
    { productId: product.id, quantity: 2 },
    { productId: other.id, quantity: 1 },
  ]);

  assert.equal((await returnItems(server, order.id, back(product.id, 3))).status, 422);
  assert.equal((await returnItems(server, order.id, back(product.id, 1))).status, 201);
  const tooMany = await returnItems(server, order.id, back(product.id, 2, 'resellable'));
  assert.equal(tooMany.status, 422);
  assert.equal(tooMany.body.error.code, 'RETURN_EXCEEDS_ORDERED');
  assert.equal((await returnItems(server, order.id, back(product.id, 1, 'resellable'))).status, 201);
  assert.equal((await returnItems(server, order.id, back(product.id, 1))).status, 422);
  assert.equal((await returnItems(server, order.id, back(other.id, 1))).status, 201);
});

test('a product that is not on the order is refused, and the whole return with it', async () => {
  const product = await createProduct(server.request, { sku: 'QTY-3', initialStock: 10 });
  const stranger = await createProduct(server.request, { sku: 'QTY-4', initialStock: 10 });
  const order = await orderIn(server, 'delivered', [{ productId: product.id, quantity: 1 }]);
  const res = await returnItems(server, order.id, {
    items: [
      { productId: product.id, quantity: 1 },
      { productId: stranger.id, quantity: 1 },
    ],
    condition: 'damaged',
  });
  assert.equal(res.status, 422);
  assert.equal(res.body.error.code, 'RETURN_EXCEEDS_ORDERED');
  // Nothing of the refused return was recorded: the unit can still come back.
  assert.equal((await returnItems(server, order.id, back(product.id, 1))).status, 201);
});

test('the same product twice in one return counts both lines', async () => {
  const product = await createProduct(server.request, { sku: 'QTY-5', initialStock: 10 });
  const order = await orderIn(server, 'delivered', [{ productId: product.id, quantity: 2 }]);
  const res = await returnItems(server, order.id, {
    items: [
      { productId: product.id, quantity: 2 },
      { productId: product.id, quantity: 1 },
    ],
    condition: 'damaged',
  });
  assert.equal(res.status, 422);
  assert.equal(res.body.error.code, 'RETURN_EXCEEDS_ORDERED');
});
