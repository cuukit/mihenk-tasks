import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { STOREFRONT_KEY, startTestServer } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

test('a missing API key is 401', async () => {
  const res = await server.request('GET', '/products', { key: null });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, 'UNAUTHORIZED');
});

test('an unknown API key is 401', async () => {
  const res = await server.request('GET', '/products', { key: 'nope' });
  assert.equal(res.status, 401);
});

test('the storefront key may read the catalog but not change it', async () => {
  assert.equal((await server.request('GET', '/products', { key: STOREFRONT_KEY })).status, 200);
  const res = await server.request('POST', '/categories', { key: STOREFRONT_KEY, body: { name: 'X' } });
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'FORBIDDEN');
});

test('keys can come from config', async () => {
  const custom = await startTestServer({ config: { apiKeys: { 'k-1': { clientId: 'ops', role: 'admin' } } } });
  try {
    assert.equal((await custom.request('GET', '/coupons', { key: 'k-1' })).status, 200);
    assert.equal((await custom.request('GET', '/coupons')).status, 401);
  } finally {
    await custom.close();
  }
});
