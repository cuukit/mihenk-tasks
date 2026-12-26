// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, useApp } from './app.mjs';
import { setDepartmentsAside } from './departments.mjs';
import { exactly, straight } from './quotes.mjs';

const app = useApp();
const ids = {};

before(async () => {
  await setDepartmentsAside(app);
  for (const [name, costCentre, domain] of [
    ['Sales', 'CC-4100', 'sales.acme.example'],
    ['Marketing', 'CC-4300', 'mkt.acme.example'],
    ['Archive', 'CC-4900', 'old.acme.example'],
  ]) {
    ids[name] = (await app.request('POST', '/api/departments', { body: { name, costCentre, domains: [domain] } })).body.id;
  }
});

const setActive = (name, active) => app.request('PATCH', `/api/departments/${ids[name]}`, { body: { active } });
const create = (fields = {}) =>
  app.request('POST', '/api/tickets', { body: { title: 'Badge reader dead', description: 'Front door.', requester: 'olga@acme.example', priority: 'normal', ...fields } });
const read = async (id) => (await app.request('GET', `/api/tickets/${id}`)).body;
const history = (page) => page.getByRole('list', { name: 'History' });
const shows = (page, department) => expect(page.getByRole('main')).toContainText(new RegExp(`Department\\s*:?\\s*${department}`));

async function fillForm(page, { title, requester }) {
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Description').fill('It started this morning.');
  await page.getByLabel('Requester email').fill(requester);
}

test('a new ticket goes to the department of the address, or to the one that is chosen', async (t) => {
  const page = await app.open(t, '/tickets/new');
  const field = page.getByLabel('Department');
  for (const [requester, choose, department] of [
    ['Olga@SALES.acme.example', null, 'Sales'],
    ['olga@acme.example', null, 'None'],
    ['olga@notsales.acme.example', null, 'None'],
    ['olga@sales.acme.example', 'No department', 'None'],
    ['olga@sales.acme.example', 'Marketing', 'Marketing'],
  ]) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'New ticket' }).click();
    await expect(field.locator('option:checked')).toHaveText(exactly("By the requester's address"));
    const title = `From ${requester}, ${choose ?? 'as it comes'}`;
    await fillForm(page, { title, requester });
    if (choose) await field.selectOption(choose);
    await page.getByRole('button', { name: 'Create ticket' }).click();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await shows(page, department);
  }
});

test('the department is changed in the form, and the history says so', async (t) => {
  const { body: ticket } = await create({ requester: 'kim@sales.acme.example' });
  const page = await app.open(t, `/tickets/${ticket.id}`);
  const edit = () => page.getByRole('link', { name: 'Edit', exact: true }).click();
  const save = () => page.getByRole('button', { name: 'Save changes' }).click();
  const field = page.getByLabel('Department');
  await shows(page, 'Sales');

  // another requester is still work for the department it was raised for
  await edit();
  await expect(field.locator('option:checked')).toHaveText('Sales');
  await page.getByLabel('Requester email').fill('kim@mkt.acme.example');
  await save();
  await expect(page.getByRole('main')).toContainText('kim@mkt.acme.example');
  await shows(page, 'Sales');

  await edit();
  await field.selectOption('Marketing');
  await save();
  await shows(page, 'Marketing');
  await expect(history(page)).toContainText('Ada Lovelace moved the ticket to Marketing');

  await edit();
  await field.selectOption('No department');
  await save();
  await shows(page, 'None');
  await expect(history(page)).toContainText('took the ticket out of its department');
  assert.equal((await read(ticket.id)).departmentId, null);
});

test('a ticket keeps a department that became inactive', async (t) => {
  const { body: ticket } = await create({ requester: 'kim@old.acme.example' });
  await setActive('Archive', false);
  const page = await app.open(t, `/tickets/${ticket.id}`);
  await shows(page, 'Archive');
  await page.getByRole('link', { name: 'Edit', exact: true }).click();
  await expect(page.getByLabel('Department').getByRole('option', { name: 'Marketing' })).toBeAttached();
  await expect(page.getByLabel('Department').locator('option:checked')).toHaveText(/^Archive/);
  await page.getByLabel('Title').fill('Badge reader replaced');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Badge reader replaced' })).toBeVisible();
  await shows(page, 'Archive');
  assert.equal((await read(ticket.id)).departmentId, ids.Archive);

  // but nothing new goes there
  await page.getByRole('link', { name: 'New ticket' }).first().click();
  const offered = page.getByLabel('Department').getByRole('option');
  await expect(offered.filter({ hasText: 'Marketing' })).toBeAttached();
  const texts = await offered.allTextContents();
  assert.deepEqual(texts.map(straight), ["By the requester's address", 'No department', 'Marketing', 'Sales']);
  assert.equal((await create({ requester: 'lee@old.acme.example' })).body.departmentId, null);
});

test('the API takes a department that can have tickets, and gives it back everywhere', async () => {
  assert.equal((await create({ requester: 'kim@sales.acme.example', title: 'Marker one' })).body.departmentId, ids.Sales);
  assert.equal((await create({ requester: 'kim@sales.acme.example', departmentId: null })).body.departmentId, null);
  const { body: ticket } = await create({ departmentId: ids.Marketing });
  assert.equal(ticket.departmentId, ids.Marketing);
  const listed = (await app.request('GET', '/api/tickets?q=Marker%20one')).body.items;
  assert.deepEqual(listed.map((item) => item.departmentId), [ids.Sales]);

  await setActive('Archive', false);
  for (const departmentId of [9999, ids.Archive, 'Sales']) {
    for (const reply of [await create({ departmentId }), await app.request('PATCH', `/api/tickets/${ticket.id}`, { body: { departmentId } })]) {
      assert.equal(reply.status, 400, `${departmentId}: ${JSON.stringify(reply.body)}`);
      assert.ok(reply.body.error.fields?.departmentId, JSON.stringify(reply.body));
    }
  }
  assert.equal((await read(ticket.id)).departmentId, ids.Marketing);
  assert.equal((await app.request('PATCH', `/api/tickets/${ticket.id}`, { body: { departmentId: null } })).body.departmentId, null);
});
