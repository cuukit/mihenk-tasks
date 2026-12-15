// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestServer } from '../test/helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

test('a threshold that is not a whole number of 0 or more is refused', async () => {
  for (const bad of ['abc', '-1', '2.5', '']) {
    const res = await server.request('GET', `/products/low-stock?threshold=${encodeURIComponent(bad)}`);
    assert.equal(res.status, 400, bad);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR', bad);
    assert.ok(res.body.error.details.some((d) => d.field === 'threshold'), bad);
  }
});

test('a valid threshold is accepted', async () => {
  const res = await server.request('GET', '/products/low-stock?threshold=3');
  assert.equal(res.status, 200);
});
