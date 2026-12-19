// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { adjust, createProduct, history, start, stock } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('an adjustment changes onHand by delta and answers the recorded adjustment', async () => {
  const product = await createProduct(server.request, { sku: 'ADJ-1', initialStock: 10 });
  const res = await adjust(server, product.id, { delta: -3, reason: 'broken in the warehouse' });
  assert.equal(res.status, 201);
  assert.equal(res.body.productId, product.id);
  assert.equal(res.body.delta, -3);
  assert.equal(res.body.reason, 'broken in the warehouse');
  assert.equal(res.body.onHandAfter, 7);
  assert.equal(res.body.createdBy, 'backoffice');
  assert.equal(res.body.createdAt, server.clock.now().toISOString());
  assert.ok(res.body.id !== undefined && res.body.id !== null);
  const level = await stock(server, product.id);
  assert.equal(level.onHand, 7);
  assert.equal(level.available, 7);

  server.clock.advance(60_000);
  const found = await adjust(server, product.id, { delta: 2, reason: 'box behind a pallet' });
  assert.equal(found.status, 201);
  assert.equal(found.body.onHandAfter, 9);
  assert.equal((await stock(server, product.id)).onHand, 9);
});

test('the history lists the adjustments oldest first', async () => {
  const product = await createProduct(server.request, { sku: 'ADJ-2', initialStock: 5 });
  assert.deepEqual(await history(server, product.id), []);
  const first = (await adjust(server, product.id, { delta: 4, reason: 'found' })).body;
  server.clock.advance(60_000);
  const second = (await adjust(server, product.id, { delta: -1, reason: 'dropped' })).body;
  const items = await history(server, product.id);
  assert.deepEqual(items, [first, second]);
  assert.deepEqual(
    items.map((a) => [a.delta, a.reason, a.onHandAfter, a.createdBy]),
    [
      [4, 'found', 9, 'backoffice'],
      [-1, 'dropped', 8, 'backoffice'],
    ],
  );
});

test('invalid adjustments are refused naming the field, unknown products are 404', async () => {
  const product = await createProduct(server.request, { sku: 'ADJ-3', initialStock: 5 });
  const cases = [
    [{ delta: 0, reason: 'nothing' }, 'delta'],
    [{ delta: 1.5, reason: 'half' }, 'delta'],
    [{ delta: '2', reason: 'text' }, 'delta'],
    [{ delta: 2 }, 'reason'],
    [{ delta: 2, reason: '' }, 'reason'],
    [{ delta: 2, reason: 'x'.repeat(201) }, 'reason'],
  ];
  for (const [body, field] of cases) {
    const res = await adjust(server, product.id, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(res.body.error.details.some((d) => d.field === field), JSON.stringify(res.body));
  }
  assert.equal((await stock(server, product.id)).onHand, 5);
  assert.equal((await adjust(server, 'prd_999999', { delta: 1, reason: 'x' })).status, 404);
  assert.equal((await server.request('GET', '/products/prd_999999/stock/adjustments')).status, 404);
});
