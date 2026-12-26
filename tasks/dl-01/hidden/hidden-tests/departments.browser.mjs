// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { useApp } from './app.mjs';
import { isSetAside, setDepartmentsAside } from './departments.mjs';

const app = useApp();
before(() => setDepartmentsAside(app));

/** Without those the app came with, if any. */
const list = async () => (await app.request('GET', '/api/departments')).body.filter(({ name }) => !isSetAside(name));
const create = (body) => app.request('POST', '/api/departments', { body });
const change = (id, body) => app.request('PATCH', `/api/departments/${id}`, { body });

/** Only what this issue is about: other changes may give a department more fields. */
const core = ({ name, costCentre, domains, active }) => ({ name, costCentre, domains, active });

function refused(reply, ...fields) {
  assert.equal(reply.status, 400, JSON.stringify(reply.body));
  assert.equal(reply.body.error.code, 'validation_failed');
  for (const field of fields) assert.ok(reply.body.error.fields?.[field], `a message for ${field}: ${JSON.stringify(reply.body)}`);
}

test('departments are created, listed by name and changed', async () => {
  assert.deepEqual(await list(), []);
  const sales = await create({ name: 'Sales', costCentre: 'CC-4100', domains: ['Sales.ACME.example', 'crm.acme.example'] });
  assert.equal(sales.status, 201);
  assert.equal(typeof sales.body.id, 'number');
  assert.deepEqual(core(sales.body), { name: 'Sales', costCentre: 'CC-4100', domains: ['sales.acme.example', 'crm.acme.example'], active: true });
  const legal = await create({ name: 'Legal', costCentre: 'CC-4200' });
  assert.deepEqual(core(legal.body), { name: 'Legal', costCentre: 'CC-4200', domains: [], active: true });
  await create({ name: 'Production', costCentre: 'CC-4300', domains: [] });
  assert.deepEqual((await list()).map((department) => department.name), ['Legal', 'Production', 'Sales']);

  const changed = await change(legal.body.id, { name: 'Contracts', active: false });
  assert.equal(changed.status, 200);
  assert.deepEqual(core(changed.body), { name: 'Contracts', costCentre: 'CC-4200', domains: [], active: false });
  assert.deepEqual((await list()).map(({ id, name, active }) => [id, name, active])[0], [legal.body.id, 'Contracts', false]);
  assert.equal((await change(legal.body.id, { active: true })).body.active, true);
});

test('a name and a domain belong to one department', async () => {
  const human = (await create({ name: 'Human Resources', costCentre: 'CC-5100', domains: ['hr.acme.example'] })).body;
  const other = (await create({ name: 'Research', costCentre: 'CC-5200', domains: ['lab.acme.example'] })).body;
  refused(await create({ name: '  human RESOURCES ', costCentre: 'CC-5300' }), 'name');
  refused(await create({ name: 'People', costCentre: 'CC-5300', domains: ['new.acme.example', 'HR.acme.example'] }), 'domains');
  refused(await change(other.id, { name: 'HUMAN RESOURCES' }), 'name');
  refused(await change(other.id, { costCentre: 'CC-5999', domains: ['lab.acme.example', 'hr.acme.example'] }), 'domains');
  const now = await list();
  assert.deepEqual(core(now.find(({ id }) => id === other.id)), core(other));
  assert.equal(now.some(({ name }) => name === 'People'), false);

  // its own name and domains are no conflict, also written differently
  const same = await change(human.id, { name: 'Human resources', costCentre: 'CC-5101', domains: ['hr.acme.example', 'jobs.acme.example'] });
  assert.equal(same.status, 200, JSON.stringify(same.body));
  assert.deepEqual(core(same.body), { name: 'Human resources', costCentre: 'CC-5101', domains: ['hr.acme.example', 'jobs.acme.example'], active: true });

  // a domain somebody gave up can be taken
  assert.equal((await change(human.id, { domains: ['hr.acme.example'] })).status, 200);
  assert.equal((await change(other.id, { domains: ['lab.acme.example', 'jobs.acme.example'] })).status, 200);
});

test('what is not valid is refused and changes nothing', async () => {
  const before = await list();
  refused(await create({}), 'name', 'costCentre');
  refused(await create({ name: ' A ', costCentre: 'CC-6100' }), 'name');
  refused(await create({ name: 'x'.repeat(61), costCentre: 'CC-6100' }), 'name');
  for (const costCentre of ['4100', 'CC-410', 'CC-41000', 'CC 4100', 4100]) refused(await create({ name: 'Logistics', costCentre }), 'costCentre');
  refused(await create({ name: 'Logistics', costCentre: 'CC-6100', domains: 'log.acme.example' }), 'domains');
  refused(await change(before[0].id, { name: 'Logistics', costCentre: 'nothing' }), 'costCentre');
  refused(await change(before[0].id, { name: 'Logistics', active: 'no' }), 'active');
  assert.deepEqual(await list(), before);

  for (const name of ['IT', 'y'.repeat(60)]) assert.equal((await create({ name, costCentre: 'CC-6200' })).status, 201);
  const unknown = await change(9999, { active: false });
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.error.code, 'not_found');
});
