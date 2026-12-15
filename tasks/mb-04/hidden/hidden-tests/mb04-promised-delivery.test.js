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

// A clock the test moves by hand.
function clockAt(iso) {
  let now = new Date(iso);
  return { now: () => new Date(now), set: (next) => (now = new Date(next)) };
}

async function setUp(env = {}) {
  const clock = clockAt('2026-03-02T10:00:00.000Z');
  const server = await start({ clock, env });
  const product = await server.request('POST', '/products', { sku: 'DLV-1', name: 'Chair', priceCents: 900, initialStock: 100 });
  assert.equal(product.status, 201);
  async function placeAt(iso) {
    clock.set(iso);
    const res = await server.request(
      'POST',
      '/orders',
      { customerEmail: 'deniz@example.com', items: [{ productId: product.body.id, quantity: 1 }] },
      STOREFRONT,
    );
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body;
  }
  return { server, clock, placeAt };
}

let world;
before(async () => {
  world = await setUp();
});
after(() => world.server.close());

test('five business days from the day the order is placed', async () => {
  const cases = [
    ['2026-03-02T09:00:00.000Z', '2026-03-09'], // Monday -> next Monday
    ['2026-03-04T12:00:00.000Z', '2026-03-11'], // Wednesday -> next Wednesday
    ['2026-03-06T10:00:00.000Z', '2026-03-13'], // Friday -> next Friday
    ['2026-03-07T10:00:00.000Z', '2026-03-13'], // Saturday -> Friday after
    ['2026-03-08T22:00:00.000Z', '2026-03-13'], // Sunday -> Friday after
  ];
  for (const [placedAt, promised] of cases) {
    const order = await world.placeAt(placedAt);
    assert.equal(order.promisedDeliveryDate, promised, `placed ${placedAt}`);
  }
});

test('the day is the UTC day', async () => {
  const lateWednesday = await world.placeAt('2026-03-04T23:30:00.000Z');
  assert.equal(lateWednesday.promisedDeliveryDate, '2026-03-11');
  const earlyThursday = await world.placeAt('2026-03-05T00:30:00.000Z');
  assert.equal(earlyThursday.promisedDeliveryDate, '2026-03-12');
});

test('every order response carries it, and it does not move', async () => {
  const order = await world.placeAt('2026-03-06T10:00:00.000Z');
  world.clock.set('2026-03-10T08:00:00.000Z');
  const paid = await world.server.request('POST', `/orders/${order.id}/pay`, { paymentRef: 'ch_1' }, STOREFRONT);
  assert.equal(paid.body.promisedDeliveryDate, '2026-03-13');
  const shipped = await world.server.request('POST', `/orders/${order.id}/ship`, { trackingNumber: 'TRK-3' });
  assert.equal(shipped.body.promisedDeliveryDate, '2026-03-13');

  const one = await world.server.request('GET', `/orders/${order.id}`, undefined, STOREFRONT);
  assert.equal(one.body.promisedDeliveryDate, '2026-03-13');
  const list = await world.server.request('GET', '/orders?limit=100', undefined, STOREFRONT);
  const listed = list.body.items.find((o) => o.id === order.id);
  assert.equal(listed.promisedDeliveryDate, '2026-03-13');
  assert.ok(list.body.items.every((o) => /^\d{4}-\d{2}-\d{2}$/.test(o.promisedDeliveryDate)));
});

test('SHOP_DELIVERY_BUSINESS_DAYS changes the number of days', async () => {
  const slow = await setUp({ SHOP_DELIVERY_BUSINESS_DAYS: '2' });
  try {
    const thursday = await slow.placeAt('2026-03-05T10:00:00.000Z');
    assert.equal(thursday.promisedDeliveryDate, '2026-03-09');
    const saturday = await slow.placeAt('2026-03-07T10:00:00.000Z');
    assert.equal(saturday.promisedDeliveryDate, '2026-03-10');
  } finally {
    await slow.server.close();
  }
  const fast = await setUp({ SHOP_DELIVERY_BUSINESS_DAYS: '10' });
  try {
    const monday = await fast.placeAt('2026-03-02T10:00:00.000Z');
    assert.equal(monday.promisedDeliveryDate, '2026-03-16');
  } finally {
    await fast.server.close();
  }
});

// Serves an app built with createApp and answers one request.
async function once(app, method, path, body, key) {
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  try {
    const res = await fetch(`http://127.0.0.1:${app.server.address().port}${path}`, {
      method,
      headers: { 'x-api-key': key, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  } finally {
    await new Promise((resolve) => app.server.close(resolve));
  }
}

test('changing the setting later does not move a promise already made', async () => {
  const clock = clockAt('2026-03-06T10:00:00.000Z');
  const first = createApp({ clock, env: {} });
  const product = await once(first, 'POST', '/products', { sku: 'DLV-2', name: 'Desk', priceCents: 100, initialStock: 5 }, ADMIN);
  assert.equal(product.status, 201);
  const items = [{ productId: product.body.id, quantity: 1 }];
  const order = await once(first, 'POST', '/orders', { customerEmail: 'e@example.com', items }, STOREFRONT);
  assert.equal(order.body.promisedDeliveryDate, '2026-03-13');

  // The same data, served after a restart with a slower carrier.
  const restarted = createApp({ clock, store: first.store, env: { SHOP_DELIVERY_BUSINESS_DAYS: '10' } });
  const res = await once(restarted, 'GET', `/orders/${order.body.id}`, undefined, STOREFRONT);
  assert.equal(res.status, 200);
  assert.equal(res.body.promisedDeliveryDate, '2026-03-13');
});
