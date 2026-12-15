// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

const ADMIN = 'dev-admin-key';
const STOREFRONT = 'dev-storefront-key';

async function start(options = {}) {
  const app = createApp({ clock: { now: () => new Date('2026-03-02T10:00:00.000Z') }, ...options });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  async function request(method, path, body, key = ADMIN) {
    const res = await fetch(base + path, {
      method,
      headers: { 'x-api-key': key, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const json = (res.headers.get('content-type') ?? '').startsWith('application/json');
    return { status: res.status, body: text && json ? JSON.parse(text) : undefined, text };
  }
  return { request, close: () => new Promise((resolve) => app.server.close(resolve)) };
}

let server;
let productId;
before(async () => {
  server = await start();
  const product = await server.request('POST', '/products', { sku: 'RFD-1', name: 'Vase', priceCents: 2000, initialStock: 100 });
  productId = product.body.id;
});
after(() => server.close());

// Two vases: 40.00 + 4.99 shipping + 3.20 tax = 48.19.
async function order({ pay = true } = {}) {
  const placed = await server.request(
    'POST',
    '/orders',
    { customerEmail: 'efe@example.com', items: [{ productId, quantity: 2 }] },
    STOREFRONT,
  );
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  assert.equal(placed.body.totalCents, 4819);
  if (pay) await server.request('POST', `/orders/${placed.body.id}/pay`, { paymentRef: 'ch_3' }, STOREFRONT);
  return placed.body.id;
}

const refund = (id, body, key = ADMIN) => server.request('POST', `/orders/${id}/refunds`, body, key);

test('records refunds and sums them', async () => {
  const id = await order();
  const first = await refund(id, { amountCents: 1000, reason: 'one vase arrived chipped' });
  assert.equal(first.status, 201, JSON.stringify(first.body));
  assert.equal(typeof first.body.id, 'string');
  assert.equal(first.body.orderId, id);
  assert.equal(first.body.amountCents, 1000);
  assert.equal(first.body.reason, 'one vase arrived chipped');
  assert.equal(typeof first.body.createdAt, 'string');
  assert.equal((await refund(id, { amountCents: 819, reason: 'late' })).status, 201);

  const list = await server.request('GET', `/orders/${id}/refunds`);
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.items.map((r) => r.amountCents), [1000, 819]);
  assert.equal(list.body.items[0].id, first.body.id);
  assert.equal(list.body.refundedCents, 1819);
  assert.equal(list.body.remainingCents, 3000);
});

test('refunds never exceed what was paid', async () => {
  const id = await order();
  assert.equal((await refund(id, { amountCents: 4000, reason: 'a' })).status, 201);
  const over = await refund(id, { amountCents: 820, reason: 'b' });
  assert.equal(over.status, 422);
  assert.equal(over.body.error.code, 'REFUND_EXCEEDS_TOTAL');
  assert.equal((await refund(id, { amountCents: 819, reason: 'c' })).status, 201);
  const more = await refund(id, { amountCents: 1, reason: 'd' });
  assert.equal(more.status, 422);
  assert.equal(more.body.error.code, 'REFUND_EXCEEDS_TOTAL');

  const list = await server.request('GET', `/orders/${id}/refunds`);
  assert.equal(list.body.items.length, 2);
  assert.equal(list.body.refundedCents, 4819);
  assert.equal(list.body.remainingCents, 0);
});

test('a single refund above the total is refused too', async () => {
  const id = await order();
  const res = await refund(id, { amountCents: 4820, reason: 'all of it and more' });
  assert.equal(res.status, 422);
  assert.equal(res.body.error.code, 'REFUND_EXCEEDS_TOTAL');
  assert.equal((await server.request('GET', `/orders/${id}/refunds`)).body.items.length, 0);
});

test('only paid, shipped or delivered orders can be refunded', async () => {
  const pending = await order({ pay: false });
  const res = await refund(pending, { amountCents: 100, reason: 'x' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'ORDER_NOT_REFUNDABLE');

  const shipped = await order();
  await server.request('POST', `/orders/${shipped}/ship`, { trackingNumber: 'TRK-5' });
  assert.equal((await refund(shipped, { amountCents: 100, reason: 'x' })).status, 201);
  await server.request('POST', `/orders/${shipped}/deliver`);
  assert.equal((await refund(shipped, { amountCents: 100, reason: 'y' })).status, 201);
});

test('the order keeps its amounts and its status', async () => {
  const id = await order();
  await refund(id, { amountCents: 500, reason: 'goodwill' });
  const res = await server.request('GET', `/orders/${id}`);
  assert.equal(res.body.status, 'paid');
  assert.equal(res.body.totalCents, 4819);
  assert.equal(res.body.subtotalCents, 4000);
});

test('input is validated', async () => {
  const id = await order();
  for (const body of [{ amountCents: 0, reason: 'x' }, { amountCents: 1.5, reason: 'x' }, { amountCents: 100 }, { amountCents: 100, reason: '' }]) {
    const res = await refund(id, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  }
  assert.equal((await server.request('GET', `/orders/${id}/refunds`)).body.refundedCents, 0);
});

test('unknown orders and the storefront key', async () => {
  assert.equal((await refund('ord_nope', { amountCents: 1, reason: 'x' })).status, 404);
  assert.equal((await server.request('GET', '/orders/ord_nope/refunds')).status, 404);
  const id = await order();
  assert.equal((await refund(id, { amountCents: 1, reason: 'x' }, STOREFRONT)).status, 403);
  assert.equal((await server.request('GET', `/orders/${id}/refunds`, undefined, STOREFRONT)).status, 403);
});
