// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

const ADMIN = 'dev-admin-key';
let app;
let base;

async function request(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'x-api-key': ADMIN, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : undefined };
}

async function ok(method, path, body) {
  const res = await request(method, path, body);
  assert.ok(res.status < 300, `${method} ${path} -> ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

let coffee;
let customers;

before(async () => {
  let now = Date.parse('2026-05-01T12:00:00.000Z');
  const clock = { now: () => new Date((now += 1000)) };
  app = createApp({ seed: false, clock });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.address().port}`;

  coffee = await ok('POST', '/categories', { name: 'Coffee' });
  const gear = await ok('POST', '/categories', { name: 'Gear' });
  await ok('POST', '/categories', { name: 'Tea' });
  await ok('POST', '/categories', { name: 'Books' });
  // 6 coffee products, 1 gear product.
  for (let i = 1; i <= 6; i += 1) {
    await ok('POST', '/products', { sku: `C-${i}`, name: `Coffee ${i}`, priceCents: 1000, categoryId: coffee.id, initialStock: 50 });
  }
  await ok('POST', '/products', { sku: 'G-1', name: 'Grinder', priceCents: 5000, categoryId: gear.id, initialStock: 5 });

  customers = [];
  for (let i = 1; i <= 3; i += 1) {
    customers.push(await ok('POST', '/customers', { name: `Customer ${i}`, email: `c${i}@example.com` }));
  }
  const product = (await ok('GET', '/products?category=coffee&limit=1')).items[0];
  for (let i = 0; i < 4; i += 1) {
    await ok('POST', '/orders', { customerId: customers[0].id, items: [{ productId: product.id, quantity: 1 }] });
  }
});

after(() => new Promise((resolve) => app.server.close(resolve)));

async function page(path) {
  const res = await request('GET', path);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body;
}

test('categories: exact multiple of limit ends without hasMore', async () => {
  const first = await page('/categories?limit=2&page=1');
  assert.equal(first.items.length, 2);
  assert.equal(first.hasMore, true);
  const last = await page('/categories?limit=2&page=2');
  assert.equal(last.items.length, 2);
  assert.equal(last.total, 4);
  assert.equal(last.hasMore, false);
  const all = await page('/categories?limit=4');
  assert.equal(all.hasMore, false);
});

test('categories: partial last page and pages past the end', async () => {
  const partial = await page('/categories?limit=3&page=2');
  assert.equal(partial.items.length, 1);
  assert.equal(partial.hasMore, false);
  const beyond = await page('/categories?limit=2&page=5');
  assert.deepEqual(beyond.items, []);
  assert.equal(beyond.hasMore, false);
  assert.equal(beyond.page, 5);
  assert.equal(beyond.limit, 2);
  assert.equal(beyond.total, 4);
});

test('products: hasMore follows the filtered list', async () => {
  const filteredLast = await page('/products?category=coffee&limit=3&page=2');
  assert.equal(filteredLast.items.length, 3);
  assert.equal(filteredLast.total, 6);
  assert.equal(filteredLast.hasMore, false);
  const filteredFirst = await page('/products?category=coffee&limit=3&page=1');
  assert.equal(filteredFirst.hasMore, true);
  // Unfiltered there are 7 products, so page 2 of 3 still has one after it.
  const unfiltered = await page('/products?limit=3&page=2');
  assert.equal(unfiltered.hasMore, true);
  const single = await page('/products?q=grinder&limit=1');
  assert.equal(single.items.length, 1);
  assert.equal(single.hasMore, false);
});

test('customers: exact multiple and single-item pages', async () => {
  const last = await page('/customers?limit=1&page=3');
  assert.equal(last.items.length, 1);
  assert.equal(last.hasMore, false);
  const middle = await page('/customers?limit=1&page=2');
  assert.equal(middle.hasMore, true);
  const byEmail = await page('/customers?email=c2@example.com&limit=1');
  assert.equal(byEmail.total, 1);
  assert.equal(byEmail.hasMore, false);
});

test('orders: exact multiple of limit, with and without filters', async () => {
  const last = await page('/orders?limit=2&page=2');
  assert.equal(last.items.length, 2);
  assert.equal(last.hasMore, false);
  const first = await page('/orders?limit=2&page=1');
  assert.equal(first.hasMore, true);
  const filtered = await page(`/orders?customerId=${customers[0].id}&status=pending&limit=4`);
  assert.equal(filtered.items.length, 4);
  assert.equal(filtered.hasMore, false);
});

test('coupons: empty list and exact multiple', async () => {
  const empty = await page('/coupons?limit=1');
  assert.deepEqual(empty.items, []);
  assert.equal(empty.total, 0);
  assert.equal(empty.hasMore, false);
  await ok('POST', '/coupons', { code: 'ONE', type: 'fixed', value: 100 });
  await ok('POST', '/coupons', { code: 'TWO', type: 'fixed', value: 200 });
  const exact = await page('/coupons?limit=2');
  assert.equal(exact.items.length, 2);
  assert.equal(exact.hasMore, false);
  const first = await page('/coupons?limit=1');
  assert.equal(first.hasMore, true);
});
