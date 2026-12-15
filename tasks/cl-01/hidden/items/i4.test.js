// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestServer } from '../test/helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

async function refused(path, field) {
  const res = await server.request('GET', path);
  assert.equal(res.status, 400, path);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR', path);
  const fields = (res.body.error.details ?? []).map((d) => d.field);
  assert.ok(fields.some((f) => (Array.isArray(field) ? field.includes(f) : f === field)), `${path}: ${JSON.stringify(fields)}`);
}

test('a from or to that is not a YYYY-MM-DD day is refused, naming the parameter', async () => {
  await refused('/orders?from=yesterday', 'from');
  await refused('/orders?to=03/04/2026', 'to');
  await refused('/orders?from=2026-02-30', 'from');
  await refused('/orders?to=2026-3-4', 'to');
});

test('from after to is refused', async () => {
  await refused('/orders?from=2026-03-05&to=2026-03-01', ['from', 'to']);
});

test('an unknown sort is refused', async () => {
  await refused('/orders?sort=price', 'sort');
});

test('valid filters are still accepted', async () => {
  const res = await server.request('GET', '/orders?from=2026-03-01&to=2026-03-01&sort=newest');
  assert.equal(res.status, 200);
});
