import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestServer } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

test('GET /health needs no key', async () => {
  const res = await server.request('GET', '/health', { key: null });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok' });
});

test('other routes need a key', async () => {
  const res = await server.request('GET', '/orders', { key: null });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, 'UNAUTHORIZED');
});

test('an unknown route is 404 and a wrong method 405', async () => {
  assert.equal((await server.request('GET', '/nope')).status, 404);
  const res = await server.request('DELETE', '/orders');
  assert.equal(res.status, 405);
  assert.match(res.headers.get('allow'), /GET/);
});
