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
before(async () => {
  server = await start();
  const add = async (sku, name, initialStock, active = true) => {
    const res = await server.request('POST', '/products', { sku, name, priceCents: 500, initialStock, active });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body;
  };
  await add('TEA-GRN', 'Green Tea', 5);
  await add('TEA-BLK', 'Black Tea', 0);
  await add('MUG-TEA', 'Travel Mug', 2);
  const beans = await add('COF-1', 'Coffee Beans', 3);
  await add('TEA-OLD', 'Old Tea', 9, false);
  // Every bag of beans is reserved by a pending order: none available.
  const order = await server.request(
    'POST',
    '/orders',
    { customerEmail: 'x@example.com', items: [{ productId: beans.id, quantity: 3 }] },
    STOREFRONT,
  );
  assert.equal(order.status, 201);
});
after(() => server.close());

async function names(query) {
  const res = await server.request('GET', `/products${query}`, undefined, STOREFRONT);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.items.map((p) => p.name).sort();
}

test('search ignores case', async () => {
  assert.deepEqual(await names('?q=green'), ['Green Tea']);
  assert.deepEqual(await names('?q=GREEN%20TEA'), ['Green Tea']);
  assert.deepEqual(await names('?q=coffee'), ['Coffee Beans']);
});

test('search matches part of the SKU', async () => {
  assert.deepEqual(await names('?q=TEA-GRN'), ['Green Tea']);
  assert.deepEqual(await names('?q=grn'), ['Green Tea']);
  assert.deepEqual(await names('?q=cof-'), ['Coffee Beans']);
  assert.deepEqual(await names('?q=tea'), ['Black Tea', 'Green Tea', 'Travel Mug']);
});

test('spaces around q are ignored and an empty q is no filter', async () => {
  assert.deepEqual(await names('?q=%20%20mug%20'), ['Travel Mug']);
  assert.deepEqual(await names('?q='), ['Black Tea', 'Coffee Beans', 'Green Tea', 'Travel Mug']);
  assert.deepEqual(await names('?q=%20'), ['Black Tea', 'Coffee Beans', 'Green Tea', 'Travel Mug']);
});

test('inStock=true keeps what is available', async () => {
  assert.deepEqual(await names('?inStock=true'), ['Green Tea', 'Travel Mug']);
  assert.deepEqual(await names('?q=tea&inStock=true'), ['Green Tea', 'Travel Mug']);
  assert.deepEqual(await names('?q=beans&inStock=true'), []);
});

test('without inStock nothing changes', async () => {
  assert.deepEqual(await names(''), ['Black Tea', 'Coffee Beans', 'Green Tea', 'Travel Mug']);
});
