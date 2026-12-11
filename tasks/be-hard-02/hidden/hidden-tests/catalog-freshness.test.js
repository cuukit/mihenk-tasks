// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';

async function start() {
  let now = Date.parse('2026-04-01T09:00:00.000Z');
  const app = createApp({ seed: false, clock: { now: () => new Date(now) } });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;

  async function request(method, path, { body, key = 'dev-admin-key', headers = {} } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: { 'x-api-key': key, ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, etag: res.headers.get('etag'), body: text ? JSON.parse(text) : undefined };
  }

  async function ok(method, path, body) {
    const res = await request(method, path, { body });
    assert.ok(res.status < 300, `${method} ${path} -> ${res.status} ${JSON.stringify(res.body)}`);
    return res.body;
  }

  const store = { request, ok, tick: () => (now += 60_000), close: () => new Promise((r) => app.server.close(r)) };
  store.coffee = await ok('POST', '/categories', { name: 'Coffee' });
  store.gear = await ok('POST', '/categories', { name: 'Brewing Gear' });
  store.accessories = await ok('POST', '/categories', { name: 'Accessories' });
  const add = (sku, name, priceCents, category) => ok('POST', '/products', { sku, name, priceCents, categoryId: category.id, initialStock: 10 });
  store.aeropress = await add('GEAR-AERO', 'AeroPress', 3995, store.accessories);
  store.mug = await add('ACC-MUG', 'Stoneware Mug', 1800, store.accessories);
  store.v60 = await add('GEAR-V60', 'V60 Dripper', 2400, store.gear);
  store.kenya = await add('COF-KEN', 'Kenya Nyeri', 1600, store.coffee);
  store.peru = await add('COF-PER', 'Decaf Peru', 1400, store.coffee);
  return store;
}

const storefront = (store, path, headers) => store.request('GET', path, { key: 'dev-storefront-key', headers });
const skus = (res) => res.body.items.map((p) => p.sku);
const counts = (summary) => Object.fromEntries(summary.categories.map((c) => [c.slug, c.productCount]));

// Warm every listing the storefront reads, as real traffic does.
async function browse(store) {
  for (const path of ['/products', '/products?category=coffee', '/products?category=brewing-gear', '/products?category=accessories', '/catalog/summary']) {
    assert.equal((await storefront(store, path)).status, 200);
  }
}

test('a product moved to another category leaves the old one and shows in the new one', async () => {
  const store = await start();
  try {
    await browse(store);
    await store.ok('PATCH', `/products/${store.aeropress.id}`, { categoryId: store.gear.id });

    assert.deepEqual(skus(await storefront(store, '/products?category=accessories')), ['ACC-MUG']);
    assert.deepEqual(skus(await storefront(store, '/products?category=brewing-gear')), ['GEAR-AERO', 'GEAR-V60']);
    const summary = (await storefront(store, '/catalog/summary')).body;
    assert.deepEqual(counts(summary), { accessories: 1, 'brewing-gear': 2, coffee: 2 });
    assert.equal(summary.productCount, 5);
  } finally {
    await store.close();
  }
});

test('a move shows even to a client that sends the ETag it already had', async () => {
  const store = await start();
  try {
    const before = await storefront(store, '/products?category=accessories');
    await store.ok('PATCH', `/products/${store.mug.id}`, { categoryId: store.coffee.id });
    const after = await storefront(store, '/products?category=accessories', { 'if-none-match': before.etag });
    assert.equal(after.status, 200);
    assert.deepEqual(skus(after), ['GEAR-AERO']);
  } finally {
    await store.close();
  }
});

test('prices from the bulk upload show in every listing and the feed', async () => {
  const store = await start();
  try {
    await browse(store);
    const feedBefore = (await storefront(store, '/feeds/catalog')).body;
    assert.equal(feedBefore.items.find((i) => i.sku === 'COF-KEN').priceCents, 1600);

    store.tick();
    const result = await store.ok('POST', '/products/prices', { prices: [{ sku: 'COF-KEN', priceCents: 1450 }, { sku: 'ACC-MUG', priceCents: 1600 }] });
    assert.deepEqual(result.updated.sort(), [store.kenya.id, store.mug.id].sort());

    const priceOf = (res, sku) => res.body.items.find((p) => p.sku === sku).priceCents;
    assert.equal(priceOf(await storefront(store, '/products?category=coffee'), 'COF-KEN'), 1450);
    assert.equal(priceOf(await storefront(store, '/products'), 'COF-KEN'), 1450);
    assert.equal(priceOf(await storefront(store, '/products?q=mug'), 'ACC-MUG'), 1600);
    assert.equal(priceOf(await storefront(store, '/products?category=accessories'), 'ACC-MUG'), 1600);
    assert.equal((await storefront(store, '/feeds/catalog')).body.items.find((i) => i.sku === 'COF-KEN').priceCents, 1450);
  } finally {
    await store.close();
  }
});

test('after a bulk upload a client holding the old ETag gets the new listing, not 304', async () => {
  const store = await start();
  try {
    const before = await storefront(store, '/products?category=coffee');
    const summaryBefore = await storefront(store, '/catalog/summary');
    await store.ok('POST', '/products/prices', { prices: [{ sku: 'COF-PER', priceCents: 1300 }] });
    const after = await storefront(store, '/products?category=coffee', { 'if-none-match': before.etag });
    assert.equal(after.status, 200);
    assert.equal(after.body.items.find((p) => p.sku === 'COF-PER').priceCents, 1300);
    assert.notEqual(after.etag, before.etag);
    const summaryAfter = await storefront(store, '/catalog/summary', { 'if-none-match': summaryBefore.etag });
    assert.equal(summaryAfter.status, 200);
  } finally {
    await store.close();
  }
});

test('the change history shows the prices the upload changed', async () => {
  const store = await start();
  try {
    store.tick();
    await store.ok('POST', '/products/prices', {
      prices: [
        { sku: 'GEAR-V60', priceCents: 2200 },
        { sku: 'ACC-MUG', priceCents: 1800 },
      ],
    });
    const history = (await store.ok('GET', `/audit?type=product.updated&subjectId=${store.v60.id}`)).items;
    assert.equal(history.length, 1);
    assert.equal(history[0].data.priceCents, 2200);
    assert.equal(history[0].at, '2026-04-01T09:01:00.000Z');
  } finally {
    await store.close();
  }
});

test('archiving after a move empties the new category, not the old one', async () => {
  const store = await start();
  try {
    await browse(store);
    await store.ok('PATCH', `/products/${store.v60.id}`, { categoryId: store.coffee.id });
    await browse(store);
    await store.ok('DELETE', `/products/${store.v60.id}`);
    assert.deepEqual(skus(await storefront(store, '/products?category=coffee')), ['COF-PER', 'COF-KEN']);
    assert.deepEqual(skus(await storefront(store, '/products?category=brewing-gear')), []);
    assert.deepEqual(counts((await storefront(store, '/catalog/summary')).body), { accessories: 2, 'brewing-gear': 0, coffee: 2 });
  } finally {
    await store.close();
  }
});
