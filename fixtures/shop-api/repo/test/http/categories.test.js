import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestServer } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

test('creates a category with a slug', async () => {
  const res = await server.request('POST', '/categories', { body: { name: 'Brewing Gear' } });
  assert.equal(res.status, 201);
  assert.equal(res.body.slug, 'brewing-gear');
  assert.match(res.body.id, /^cat_\d{6}$/);
});

test('refuses a second category with the same slug', async () => {
  await server.request('POST', '/categories', { body: { name: 'Tea' } });
  const res = await server.request('POST', '/categories', { body: { name: 'TEA' } });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'CATEGORY_EXISTS');
});

test('lists categories by name', async () => {
  await server.request('POST', '/categories', { body: { name: 'Accessories' } });
  const res = await server.request('GET', '/categories');
  assert.equal(res.status, 200);
  const names = res.body.items.map((c) => c.name);
  assert.deepEqual(names, [...names].sort());
  assert.equal(res.body.total, names.length);
});
