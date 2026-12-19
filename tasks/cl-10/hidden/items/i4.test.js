// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { adjust, createProduct, orderIn, returnItems, start, stock, STOREFRONT_KEY } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('the storefront may not adjust stock, read the history or record returns', async () => {
  const product = await createProduct(server.request, { sku: 'ROLE-1', initialStock: 5 });
  const order = await orderIn(server, 'delivered', [{ productId: product.id, quantity: 1 }]);

  const adjusted = await adjust(server, product.id, { delta: 1, reason: 'found' }, STOREFRONT_KEY);
  assert.equal(adjusted.status, 403);
  const read = await server.request('GET', `/products/${product.id}/stock/adjustments`, { key: STOREFRONT_KEY });
  assert.equal(read.status, 403);
  const returned = await returnItems(
    server,
    order.id,
    { items: [{ productId: product.id, quantity: 1 }], condition: 'resellable' },
    STOREFRONT_KEY,
  );
  assert.equal(returned.status, 403);
  assert.equal((await stock(server, product.id)).onHand, 4);
});
