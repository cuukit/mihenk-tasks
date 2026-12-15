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

const INTERNAL = ['paymentRef', 'riskScore', 'internalNote'];

// Every key at any depth of a JSON value.
function keysOf(value, out = new Set()) {
  if (Array.isArray(value)) value.forEach((item) => keysOf(item, out));
  else if (value && typeof value === 'object') {
    for (const [key, inner] of Object.entries(value)) {
      out.add(key);
      keysOf(inner, out);
    }
  }
  return out;
}

function assertNoInternals(res, where) {
  const keys = keysOf(res.body);
  for (const field of INTERNAL) assert.ok(!keys.has(field), `${where} returns ${field}`);
  assert.ok(!res.text.includes('ch_live_secret_51'), `${where} returns the payment reference`);
  assert.ok(!res.text.includes('asked for a discount twice'), `${where} returns the note`);
}

function assertDocumented(order) {
  for (const field of ['id', 'customerEmail', 'status', 'subtotalCents', 'shippingCents', 'taxCents', 'totalCents', 'createdAt', 'updatedAt', 'itemCount']) {
    assert.ok(Object.hasOwn(order, field), `missing ${field}`);
  }
  assert.equal(order.customerEmail, 'Burak@Mailinator.com');
  assert.equal(order.items.length, 1);
  assert.deepEqual(
    { ...order.items[0], productId: undefined },
    { productId: undefined, sku: 'LEAK-1', name: 'Kettle', quantity: 12, unitPriceCents: 5000, lineTotalCents: 60000 },
  );
  assert.equal(order.itemCount, 12);
  assert.equal(order.subtotalCents, 60000);
  assert.equal(order.shippingCents, 0);
  assert.equal(order.taxCents, 4800);
  assert.equal(order.totalCents, 64800);
}

let server;
let orderId;
let placed;
let paid;
let noted;
before(async () => {
  server = await start();
  const product = await server.request('POST', '/products', { sku: 'LEAK-1', name: 'Kettle', priceCents: 5000, initialStock: 100 });
  // A throwaway address, a large total and a large quantity: the risk score is high.
  placed = await server.request(
    'POST',
    '/orders',
    { customerEmail: 'Burak@Mailinator.com', items: [{ productId: product.body.id, quantity: 12 }] },
    STOREFRONT,
  );
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  orderId = placed.body.id;
  paid = await server.request('POST', `/orders/${orderId}/pay`, { paymentRef: 'ch_live_secret_51' }, STOREFRONT);
  assert.equal(paid.status, 200, JSON.stringify(paid.body));
  noted = await server.request('PATCH', `/orders/${orderId}/note`, { internalNote: 'asked for a discount twice' });
  assert.equal(noted.status, 200, JSON.stringify(noted.body));
});
after(() => server.close());

test('placing an order does not return the risk score', () => {
  assertNoInternals(placed, 'POST /orders');
  assertDocumented(placed.body);
});

test('paying does not return the payment reference', () => {
  assertNoInternals(paid, 'POST /orders/:id/pay');
  assert.equal(paid.body.status, 'paid');
  assert.equal(typeof paid.body.paidAt, 'string');
});

test('noting does not return the note', () => {
  assertNoInternals(noted, 'PATCH /orders/:id/note');
});

test('one order, for either key, carries only documented fields', async () => {
  for (const key of [STOREFRONT, ADMIN]) {
    const res = await server.request('GET', `/orders/${orderId}`, undefined, key);
    assert.equal(res.status, 200);
    assertNoInternals(res, `GET /orders/:id (${key})`);
    assertDocumented(res.body);
    assert.equal(res.body.status, 'paid');
  }
});

test('lists carry only documented fields', async () => {
  for (const path of ['/orders', '/orders?status=paid', '/orders?customerEmail=Burak@Mailinator.com']) {
    const res = await server.request('GET', path, undefined, ADMIN);
    assert.equal(res.status, 200);
    assertNoInternals(res, `GET ${path}`);
    const order = res.body.items.find((o) => o.id === orderId);
    assert.ok(order, `${path} lists the order`);
    assertDocumented(order);
    assert.equal(res.body.total, 1);
  }
});

test('shipping and delivering return the documented shipment fields only', async () => {
  const shipped = await server.request('POST', `/orders/${orderId}/ship`, { trackingNumber: 'TRK-77' });
  assert.equal(shipped.status, 200);
  assertNoInternals(shipped, 'POST /orders/:id/ship');
  assert.equal(shipped.body.trackingNumber, 'TRK-77');
  assert.equal(typeof shipped.body.shippedAt, 'string');
  const delivered = await server.request('POST', `/orders/${orderId}/deliver`);
  assertNoInternals(delivered, 'POST /orders/:id/deliver');
  assert.equal(typeof delivered.body.deliveredAt, 'string');
});
