// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { catalog, setActive, start, storefront } from './support.js';

let server;
let data;
before(async () => {
  server = await start();
  data = await catalog(server);
});
after(() => server.close());

async function etagBeforeAndAfter(path, change) {
  const first = await storefront(server, 'GET', path);
  const etag = first.headers.get('etag');
  assert.ok(etag, `${path} has no ETag`);
  const unchanged = await storefront(server, 'GET', path, { headers: { 'if-none-match': etag } });
  assert.equal(unchanged.status, 304, `${path} answers 304 while nothing changed`);
  await change();
  const after = await storefront(server, 'GET', path, { headers: { 'if-none-match': etag } });
  assert.equal(after.status, 200, `${path} after the change`);
  assert.ok(after.headers.get('etag'));
  assert.notEqual(after.headers.get('etag'), etag);
}

test('switching a category off moves the ETag of GET /products and GET /catalog/summary', async () => {
  await etagBeforeAndAfter('/products', () => setActive(server, data.iced.id, false));
  await etagBeforeAndAfter('/catalog/summary', () => setActive(server, data.iced.id, true));
  await etagBeforeAndAfter('/products?category=iced', () => setActive(server, data.iced.id, false));
});
