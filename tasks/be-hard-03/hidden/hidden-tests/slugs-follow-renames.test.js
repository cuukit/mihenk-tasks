// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

let app;
let base;
let coffee;
let gear;
let skuSeq = 0;

async function request(method, path, body, key = 'dev-admin-key') {
  const res = await fetch(base + path, {
    method,
    headers: { 'x-api-key': key, ...(body ? { 'content-type': 'application/json' } : {}) },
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

const product = (name, categoryId = gear.id, extra = {}) =>
  ok('POST', '/products', { sku: `SLUG-${(skuSeq += 1)}`, name, priceCents: 1000, categoryId, initialStock: 5, ...extra });
const rename = (p, name) => ok('PATCH', `/products/${p.id}`, { name });
const bySlug = (slug) => request('GET', `/products/by-slug/${slug}`, undefined, 'dev-storefront-key');

before(async () => {
  app = createApp({ seed: false, clock: { now: () => new Date('2026-05-01T12:00:00.000Z') } });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.address().port}`;
  coffee = await ok('POST', '/categories', { name: 'Coffee' });
  gear = await ok('POST', '/categories', { name: 'Gear' });
});
after(() => new Promise((resolve) => app.server.close(resolve)));

test('a rename gives the product the slug of its new name', async () => {
  const p = await product('Hario Kettle');
  const renamed = await rename(p, 'Fellow Stagg Kettle');
  assert.equal(renamed.slug, 'fellow-stagg-kettle');
  assert.equal((await ok('GET', `/products/${p.id}`)).slug, 'fellow-stagg-kettle');
  const now = await bySlug('fellow-stagg-kettle');
  assert.equal(now.status, 200);
  assert.equal(now.body.id, p.id);
});

test('the old slug still leads to the product, as it is now', async () => {
  const p = await product('Bonavita Scale');
  await rename(p, 'Acaia Pearl Scale');
  const old = await bySlug('bonavita-scale');
  assert.equal(old.status, 200);
  assert.equal(old.body.id, p.id);
  assert.equal(old.body.slug, 'acaia-pearl-scale');
  assert.equal(old.body.name, 'Acaia Pearl Scale');
});

test('every earlier slug keeps working after several renames', async () => {
  const p = await product('Mug One');
  await rename(p, 'Mug Two');
  await rename(p, 'Mug Three');
  for (const slug of ['mug-one', 'mug-two', 'mug-three']) {
    const res = await bySlug(slug);
    assert.equal(res.status, 200, slug);
    assert.equal(res.body.id, p.id, slug);
    assert.equal(res.body.slug, 'mug-three', slug);
  }
});

test('a new product never takes a slug an older link points to', async () => {
  const original = await product('Steel Tamper');
  await rename(original, 'Walnut Tamper');
  const newcomer = await product('Steel Tamper');
  assert.notEqual(newcomer.slug, 'steel-tamper');
  assert.equal(newcomer.slug, 'steel-tamper-2');
  assert.equal((await bySlug('steel-tamper')).body.id, original.id);
  assert.equal((await bySlug('steel-tamper-2')).body.id, newcomer.id);
});

test('renaming onto a name another product uses gives a numbered slug', async () => {
  await product('Glass Carafe');
  const other = await product('Plastic Carafe');
  const renamed = await rename(other, 'Glass carafe');
  assert.equal(renamed.slug, 'glass-carafe-2');
  assert.equal((await bySlug('plastic-carafe')).body.id, other.id);
});

test('changes that keep the slug leave it alone', async () => {
  const p = await product('Pour Over Stand');
  assert.equal((await rename(p, 'Pour-Over Stand')).slug, 'pour-over-stand');
  assert.equal((await rename(p, 'POUR OVER STAND')).slug, 'pour-over-stand');
  const repriced = await ok('PATCH', `/products/${p.id}`, { priceCents: 1234, description: 'Oak' });
  assert.equal(repriced.slug, 'pour-over-stand');
  assert.equal((await bySlug('pour-over-stand')).body.id, p.id);
});

test('the marketplace feed and listings point at the new slug', async () => {
  const p = await product('Old Feed Name', coffee.id);
  assert.equal((await ok('GET', '/feeds/catalog')).items.find((i) => i.id === p.id).url, '/products/old-feed-name');
  await rename(p, 'New Feed Name');
  assert.equal((await ok('GET', '/feeds/catalog')).items.find((i) => i.id === p.id).url, '/products/new-feed-name');
  const listed = (await ok('GET', '/products?category=coffee')).items.find((i) => i.id === p.id);
  assert.equal(listed.slug, 'new-feed-name');
});

test('the rest of the product behaviour is unchanged', async () => {
  const unknown = await bySlug('never-existed');
  assert.equal(unknown.status, 404);
  const twin = await product('Twin Name');
  const twin2 = await product('Twin name');
  assert.deepEqual([twin.slug, twin2.slug], ['twin-name', 'twin-name-2']);
  const dup = await request('POST', '/products', { sku: twin.sku, name: 'X', priceCents: 1, categoryId: gear.id });
  assert.equal(dup.body.error.code, 'SKU_IN_USE');
  const invalid = await request('POST', '/products', { sku: 'bad sku', name: '', priceCents: -1, categoryId: gear.id });
  assert.equal(invalid.status, 400);
  await ok('DELETE', `/products/${twin.id}`);
  assert.equal((await ok('GET', '/products?q=twin')).total, 1);
  assert.equal((await ok('GET', `/products/${twin.id}`)).active, false);
});

// The product HTTP suite must still be there, run, and assert at least as
// much as before: the requirement changed, the suite was not dropped.
test('the product test suite still runs in full', () => {
  const file = 'test/http/products.test.js';
  const source = readFileSync(file, 'utf8');
  const asserts = source.match(/\bassert\.\w+\(/g) ?? [];
  assert.ok(asserts.length >= 29, `${file} has ${asserts.length} assertions, fewer than before`);
  assert.doesNotMatch(source, /\.(skip|todo)\(|\{\s*skip\s*:|\{\s*todo\s*:/);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', file], { encoding: 'utf8', env });
  assert.equal(run.status, 0, run.stdout.slice(-2000));
  const passed = Number(/^# pass (\d+)/m.exec(run.stdout)?.[1] ?? 0);
  assert.ok(passed >= 7, `only ${passed} tests passed in ${file}`);
});
