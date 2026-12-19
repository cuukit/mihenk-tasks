// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { catalog, setActive, start } from './support.js';

let server;
let data;
before(async () => {
  server = await start();
  data = await catalog(server);
});
after(() => server.close());

test('each category change is in the audit history as category.updated', async () => {
  await setActive(server, data.iced.id, false);
  await setActive(server, data.iced.id, true);
  await setActive(server, data.coffee.id, false);

  const res = await server.request('GET', '/audit?type=category.updated');
  assert.equal(res.status, 200);
  assert.deepEqual(
    res.body.items.map((e) => [e.type, e.subjectId, e.data]),
    [
      ['category.updated', data.coffee.id, { active: false }],
      ['category.updated', data.iced.id, { active: true }],
      ['category.updated', data.iced.id, { active: false }],
    ],
  );
  const one = await server.request('GET', `/audit?type=category.updated&subjectId=${data.coffee.id}`);
  assert.deepEqual(one.body.items.map((e) => e.data), [{ active: false }]);
});
