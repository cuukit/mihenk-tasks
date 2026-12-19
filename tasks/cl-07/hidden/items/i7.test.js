// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { catalog, customer, setActive, start, storefront } from './support.js';

let server;
let data;
let buyer;
before(async () => {
  server = await start();
  data = await catalog(server);
  buyer = await customer(server);
});
after(() => server.close());

const order = (items) => ({ customerId: buyer.id, items });

test('a product of an inactive category cannot be ordered or quoted', async () => {
  await setActive(server, data.iced.id, false);
  const items = [{ productId: data.kenya.id, quantity: 1 }, { productId: data.tonic.id, quantity: 2 }];
  for (const path of ['/orders', '/cart/quote']) {
    const res = await storefront(server, 'POST', path, { body: order(items) });
    assert.equal(res.status, 422, path);
    assert.equal(res.body.error.code, 'UNKNOWN_PRODUCT', path);
    assert.ok(res.body.error.details.some((d) => d.field === 'items[1].productId'), path);
  }
  for (const product of [data.kenya, data.tonic]) {
    assert.equal((await storefront(server, 'GET', `/inventory/${product.id}`)).body.reserved, 0);
  }
  assert.equal((await storefront(server, 'GET', '/orders')).body.total, 0);
});

test('once the category is back on, its products can be ordered again', async () => {
  await setActive(server, data.iced.id, true);
  const res = await storefront(server, 'POST', '/orders', { body: order([{ productId: data.tonic.id, quantity: 2 }]) });
  assert.equal(res.status, 201);
  assert.equal((await storefront(server, 'GET', `/inventory/${data.tonic.id}`)).body.reserved, 2);
});
