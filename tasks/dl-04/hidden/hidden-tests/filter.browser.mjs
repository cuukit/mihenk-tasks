// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, useApp } from './app.mjs';
import { SET_ASIDE, setDepartmentsAside } from './departments.mjs';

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
  for (let i = 1; i <= 3; i += 1) await create(`Sales case ${i}`, 'kim@sales.acme.example');
  await create('Marketing case', 'lee@mkt.acme.example');
  const { id } = await create('Archive case', 'ana@old.acme.example');
  await app.request('PATCH', `/api/tickets/${id}`, { body: { status: 'closed' } });
  await app.request('PATCH', `/api/departments/${ids.Archive}`, { body: { active: false } });
});

async function create(title, requester) {
  const { body } = await app.request('POST', '/api/tickets', { body: { title, description: 'As before.', requester, priority: 'normal' } });
  return body;
}

const menu = (page, name) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true });
const filter = (page) => page.getByLabel('Department');
const chosen = (page, text) => expect(filter(page).locator('option:checked')).toHaveText(text);
const total = (page, count) => expect(page.getByText(/^Page 1 of /)).toHaveText(new RegExp(`· ${count} tickets?$`));
const allTickets = async () => (await app.request('GET', '/api/tickets')).body.total;

/** The titles in the list, once it has as many tickets as it should. */
async function titles(page, count) {
  await total(page, count);
  return (await page.getByRole('table').getByRole('link').allTextContents()).sort();
}

test('the list of one department is an address, and stays through a reload and a ticket', async (t) => {
  const page = await app.open(t, '/tickets');
  await filter(page).selectOption('Sales');
  await expect(page).toHaveURL(`${app.url}/tickets?department=${ids.Sales}`);
  assert.deepEqual(await titles(page, 3), ['Sales case 1', 'Sales case 2', 'Sales case 3']);

  await page.reload();
  await chosen(page, 'Sales');
  await total(page, 3);

  await page.getByRole('link', { name: 'Sales case 2' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sales case 2' })).toBeVisible();
  await page.goBack();
  await chosen(page, 'Sales');
  assert.deepEqual(await titles(page, 3), ['Sales case 1', 'Sales case 2', 'Sales case 3']);

  await page.getByRole('link', { name: 'Sales case 1' }).click();
  await page.getByRole('link', { name: 'Back to tickets' }).click();
  await chosen(page, 'Sales');
  await total(page, 3);
});

test('a link somebody sent opens the list it names', async (t) => {
  const page = await app.open(t, `/tickets?department=${ids.Marketing}`);
  await chosen(page, 'Marketing');
  assert.deepEqual(await titles(page, 1), ['Marketing case']);
  await page.goto(`${app.url}/tickets?department=none`);
  await chosen(page, 'No department');
  const named = (await app.request('GET', '/api/tickets?department=none')).body;
  await total(page, named.total);
  assert.equal(named.items.some((ticket) => ticket.departmentId !== null), false);
  assert.equal(named.total, (await allTickets()) - 5);
});

test('the menu opens the whole list again', async (t) => {
  const page = await app.open(t, `/tickets?department=${ids.Sales}`);
  await total(page, 3);
  // whatever else the list was narrowed to, from a department's list and from the whole one
  for (const from of ['Sales', 'Any department']) {
    await chosen(page, from);
    await page.getByLabel('Status').selectOption('Resolved');
    await page.getByLabel('Search', { exact: true }).fill('nobody wrote this');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByText('No tickets match these filters.')).toBeVisible();
    await menu(page, 'Tickets').click();
    await expect(page).toHaveURL(`${app.url}/tickets`);
    await chosen(page, 'Any department');
    await total(page, await allTickets());
  }
});

test('it works together with the other filters and the export', async (t) => {
  const page = await app.open(t, '/tickets');
  await expect(filter(page).getByRole('option').filter({ hasNotText: SET_ASIDE })).toHaveText(['Any department', 'No department', 'Archive (inactive)', 'Marketing', 'Sales']);
  await page.getByLabel('Search', { exact: true }).fill('case 3');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await total(page, 1);
  await filter(page).selectOption('Marketing');
  await expect(page.getByText('No tickets match these filters.')).toBeVisible();
  await filter(page).selectOption('Sales');
  assert.deepEqual(await titles(page, 1), ['Sales case 3']);
  const address = await page.getByRole('link', { name: 'Export CSV' }).getAttribute('href');
  const lines = (await app.request('GET', address)).body.trim().split('\r\n');
  assert.equal(lines.length, 2);
  assert.match(lines[1], /Sales case 3/);

  await page.goto(`${app.url}/tickets`);
  await filter(page).selectOption('Archive (inactive)');
  assert.deepEqual(await titles(page, 1), ['Archive case']);
  await page.getByLabel('Status').selectOption('Open');
  await expect(page.getByText('No tickets match these filters.')).toBeVisible();
});

test('the page for the departments has the number of tickets in each list', async (t) => {
  const page = await app.open(t, '/departments');
  const number = async (name) => {
    const headers = (await page.getByRole('columnheader').allTextContents()).map((text) => text.trim());
    return page.getByRole('row', { name: new RegExp(`^${name}`) }).locator('th, td').nth(headers.indexOf('Tickets')).getByRole('link');
  };
  await expect(page.getByRole('row', { name: /^Sales/ })).toBeVisible();
  await expect(await number('Sales')).toHaveText('3');
  await expect(await number('Marketing')).toHaveText('1');
  await (await number('Archive')).click();
  await expect(page).toHaveURL(`${app.url}/tickets?department=${ids.Archive}`);
  await chosen(page, 'Archive (inactive)');
  assert.deepEqual(await titles(page, 1), ['Archive case']);

  // a ticket more, without loading the app again
  await menu(page, 'New ticket').click();
  await page.getByLabel('Title').fill('Marketing case, again');
  await page.getByLabel('Description').fill('Still there.');
  await page.getByLabel('Requester email').fill('lee@mkt.acme.example');
  await page.getByRole('button', { name: 'Create ticket' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Marketing case, again' })).toBeVisible();
  await menu(page, 'Departments').click();
  await expect(page.getByRole('row', { name: /^Marketing/ })).toBeVisible();
  await expect(await number('Marketing')).toHaveText('2');
  await (await number('Marketing')).click();
  assert.deepEqual(await titles(page, 2), ['Marketing case', 'Marketing case, again']);
});
