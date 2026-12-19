// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMemoryStore } from '../src/persistence/memoryStore.js';
import { start, storefront } from './support.js';

test('a new category is active unless created with active: false, and PATCH switches it', async () => {
  const server = await start();
  try {
    const created = await server.request('POST', '/categories', { body: { name: 'Iced' } });
    assert.equal(created.status, 201);
    assert.equal(created.body.active, true);
    const off = await server.request('POST', '/categories', { body: { name: 'Seasonal', active: false } });
    assert.equal(off.status, 201);
    assert.equal(off.body.active, false);

    const patched = await server.request('PATCH', `/categories/${created.body.id}`, { body: { active: false } });
    assert.equal(patched.status, 200);
    assert.equal(patched.body.id, created.body.id);
    assert.equal(patched.body.active, false);
    assert.equal((await server.request('GET', `/categories/${created.body.id}`)).body.active, false);
    const back = await server.request('PATCH', `/categories/${created.body.id}`, { body: { active: true } });
    assert.equal(back.status, 200);
    assert.equal(back.body.active, true);

    assert.equal((await server.request('GET', `/categories/${off.body.id}`)).body.active, false);
    const list = await server.request('GET', '/categories');
    assert.equal(list.body.items.find((c) => c.id === created.body.id).active, true);
    for (const category of list.body.items) assert.equal(typeof category.active, 'boolean');
  } finally {
    await server.close();
  }
});

test('categories stored before the field existed are active', async () => {
  const store = createMemoryStore();
  store.put('categories', 'cat_000900', { id: 'cat_000900', name: 'Old Shelf', slug: 'old-shelf', createdAt: '2025-01-01T00:00:00.000Z' });
  const server = await start({ store });
  try {
    assert.equal((await server.request('GET', '/categories/cat_000900')).body.active, true);
    const list = await server.request('GET', '/categories');
    assert.equal(list.body.items.find((c) => c.id === 'cat_000900').active, true);
    const off = await server.request('PATCH', '/categories/cat_000900', { body: { active: false } });
    assert.equal(off.status, 200);
    assert.equal(off.body.active, false);
  } finally {
    await server.close();
  }
});

test('active must be a boolean; unknown ids are 404; the storefront may not change categories', async () => {
  const server = await start();
  try {
    const bad = await server.request('POST', '/categories', { body: { name: 'Iced', active: 'yes' } });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, 'VALIDATION_ERROR');
    assert.ok(bad.body.error.details.some((d) => d.field === 'active'));

    const created = await server.request('POST', '/categories', { body: { name: 'Iced' } });
    assert.equal(created.status, 201);
    for (const active of ['no', 0, null]) {
      const res = await server.request('PATCH', `/categories/${created.body.id}`, { body: { active } });
      assert.equal(res.status, 400, JSON.stringify(active));
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
      assert.ok(res.body.error.details.some((d) => d.field === 'active'));
    }
    assert.equal((await server.request('GET', `/categories/${created.body.id}`)).body.active, true);

    const missing = await server.request('PATCH', '/categories/cat_999999', { body: { active: false } });
    assert.equal(missing.status, 404);
    const forbidden = await storefront(server, 'PATCH', `/categories/${created.body.id}`, { body: { active: false } });
    assert.equal(forbidden.status, 403);
  } finally {
    await server.close();
  }
});
