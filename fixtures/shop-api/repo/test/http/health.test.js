import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestServer } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

test('GET /health needs no API key', async () => {
  const res = await server.request('GET', '/health', { key: null });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok' });
});

test('every response carries a request id', async () => {
  const res = await server.request('GET', '/health', { headers: { 'x-request-id': 'abc-123' } });
  assert.equal(res.headers.get('x-request-id'), 'abc-123');
});

test('unknown routes are 404 with the error shape', async () => {
  const res = await server.request('GET', '/nope');
  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});

test('wrong methods are 405 with an Allow header', async () => {
  const res = await server.request('PUT', '/health');
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'GET');
});
