// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

let app;
let base;

async function request(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'x-api-key': 'dev-admin-key', ...(body ? { 'content-type': 'application/json' } : {}) },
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

const skus = (body) => body.items.map((p) => p.sku);

before(async () => {
  app = createApp({ seed: false, clock: { now: () => new Date('2026-05-01T12:00:00.000Z') } });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const coffee = await ok('POST', '/categories', { name: 'Coffee' });
  const gear = await ok('POST', '/categories', { name: 'Gear' });
  // Names sort in the same order as prices within the list.
  const products = [
    ['P-0500', 'A beans', 500, coffee],
    ['P-1000', 'B beans', 1000, coffee],
    ['P-1500', 'C beans', 1500, coffee],
    ['P-2000', 'D dripper', 2000, gear],
    ['P-2500', 'E beans', 2500, coffee],
    ['P-0000', 'F free sample', 0, coffee],
  ];
  for (const [sku, name, priceCents, category] of products) {
    await ok('POST', '/products', { sku, name, priceCents, categoryId: category.id });
  }
  const archived = await ok('POST', '/products', { sku: 'P-1200', name: 'G old beans', priceCents: 1200, categoryId: coffee.id });
  await ok('DELETE', `/products/${archived.id}`);
});

after(() => new Promise((resolve) => app.server.close(resolve)));

async function list(query) {
  const res = await request('GET', `/products?${query}`);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body;
}

test('both bounds are inclusive', async () => {
  const body = await list('minPriceCents=1000&maxPriceCents=2000');
  assert.deepEqual(skus(body), ['P-1000', 'P-1500', 'P-2000']);
  assert.equal(body.total, 3);
});

test('each bound works alone', async () => {
  assert.deepEqual(skus(await list('minPriceCents=1500')), ['P-1500', 'P-2000', 'P-2500']);
  assert.deepEqual(skus(await list('maxPriceCents=1000')), ['P-0500', 'P-1000', 'P-0000']);
  assert.deepEqual(skus(await list('maxPriceCents=0')), ['P-0000']);
});

test('equal bounds select one price', async () => {
  assert.deepEqual(skus(await list('minPriceCents=1500&maxPriceCents=1500')), ['P-1500']);
  assert.deepEqual(skus(await list('minPriceCents=1501&maxPriceCents=1999')), []);
});

test('combines with category and name filters', async () => {
  assert.deepEqual(skus(await list('category=coffee&minPriceCents=1000&maxPriceCents=2500')), ['P-1000', 'P-1500', 'P-2500']);
  assert.deepEqual(skus(await list('q=beans&maxPriceCents=1500')), ['P-0500', 'P-1000', 'P-1500']);
});

test('total and pages come from the filtered list', async () => {
  const first = await list('minPriceCents=1000&limit=2&page=1');
  assert.deepEqual(skus(first), ['P-1000', 'P-1500']);
  assert.equal(first.total, 4);
  const second = await list('minPriceCents=1000&limit=2&page=2');
  assert.deepEqual(skus(second), ['P-2000', 'P-2500']);
  assert.equal(second.total, 4);
});

test('invalid values are 400 naming the parameter', async () => {
  for (const [query, field] of [
    ['minPriceCents=abc', 'minPriceCents'],
    ['maxPriceCents=-1', 'maxPriceCents'],
    ['minPriceCents=9.99', 'minPriceCents'],
    ['maxPriceCents=12abc', 'maxPriceCents'],
  ]) {
    const res = await request('GET', `/products?${query}`);
    assert.equal(res.status, 400, query);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR', query);
    assert.ok(
      res.body.error.details.some((d) => d.field === field),
      `${query}: ${JSON.stringify(res.body.error.details)}`,
    );
  }
});

test('min above max is 400 on minPriceCents', async () => {
  const res = await request('GET', '/products?minPriceCents=2000&maxPriceCents=1000');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  assert.ok(res.body.error.details.some((d) => d.field === 'minPriceCents'));
});

test('without the parameters nothing changes', async () => {
  const body = await list('limit=100');
  assert.equal(body.total, 6);
  assert.deepEqual(skus(body), ['P-0500', 'P-1000', 'P-1500', 'P-2000', 'P-2500', 'P-0000']);
});
