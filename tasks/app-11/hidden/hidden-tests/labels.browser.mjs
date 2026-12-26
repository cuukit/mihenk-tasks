// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';
import { somewhere } from './quotes.mjs';

const app = useApp();

const get = async (address) => (await app.request('GET', address)).body;
const newTicket = async (title, labels, more = {}) => {
  const { status, body } = await app.request('POST', '/api/tickets', { body: { title, description: 'As the title says.', requester: 'mia@acme.example', priority: 'normal', labels, ...more } });
  assert.equal(status, 201);
  return body;
};
const patch = (id, body) => app.request('PATCH', `/api/tickets/${id}`, { body, headers: { 'X-User-Id': 'u1' } });
/** The order in which a ticket has its labels is nobody's business here. */
const labelsOf = async (id) => (await get(`/api/tickets/${id}`)).labels.toSorted();

/** The rows of an export as objects by its heading. No title used here has a comma in it. */
async function exported(address) {
  const [header, ...rows] = (await get(address)).trim().split('\r\n').map((line) => line.split(','));
  return rows.map((row) => Object.fromEntries(row.map((cell, i) => [header[i], cell])));
}

/** The desk in a browser. Should it ask before it removes something, the answer is yes. */
async function open(t, address) {
  const page = await app.open(t, address);
  page.on('dialog', (dialog) => dialog.accept());
  return page;
}

const labelRow = (page, name) => page.getByRole('row').filter({ has: page.getByRole('cell', { name, exact: true }).or(page.getByRole('rowheader', { name, exact: true })) });
/** A button of one label; while its form is open there may be no such row, so the form is looked for on the page. */
const act = (page, name, action) => labelRow(page, name).getByRole('button', { name: new RegExp(`^${action}`) }).click();
const save = (page) => page.getByRole('button', { name: /^Save/ }).click();

async function openLabels(t) {
  const page = await open(t, '/tickets');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Labels', exact: true }).click();
  await expect(page.getByRole('columnheader', { name: 'Label', exact: true })).toBeVisible();
  return page;
}

async function rename(page, from, to, becomes = to) {
  await act(page, from, 'Rename');
  await page.getByLabel('New name', { exact: true }).fill(to);
  await save(page);
  await expect(labelRow(page, becomes)).toHaveCount(1);
  await expect(labelRow(page, from)).toHaveCount(0);
}

async function merge(page, from, into) {
  await act(page, from, 'Merge');
  await page.getByLabel('Merge into', { exact: true }).selectOption(into);
  await save(page);
  await expect(labelRow(page, from)).toHaveCount(0);
}

async function remove(page, name) {
  await act(page, name, 'Remove');
  await expect(labelRow(page, name)).toHaveCount(0);
}

/** Writes a ticket in the form, and waits until it is there. */
async function writeTicket(page, title, labels) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'New ticket', exact: true }).click();
  for (const [field, value] of [['Title', title], ['Description', 'As the title says.'], ['Requester email', 'mia@acme.example'], ['Labels', labels]]) await page.getByLabel(field, { exact: true }).fill(value);
  await page.getByRole('button', { name: 'Create ticket' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
}

const ticketRow = (page, title) => page.getByRole('table').getByRole('row').filter({ has: page.getByRole('link', { name: title, exact: true }) });
const labelsIn = (place) => place.getByRole('list', { name: 'Labels' }).getByRole('listitem');
const labelFilter = (page) => page.getByRole('combobox', { name: 'Label', exact: true });

test('the page lists the labels on tickets and how many have each', async (t) => {
  await newTicket('Ladder is missing', ['zz-last', 'hardware']);
  const counts = {};
  for (const { labels } of (await get('/api/tickets?pageSize=100')).items) for (const label of labels) counts[label] = (counts[label] ?? 0) + 1;
  const page = await openLabels(t);
  await expect(page.getByRole('columnheader', { name: 'Tickets', exact: true })).toBeVisible();
  await expect(labelRow(page, 'zz-last')).toHaveCount(1);
  const rows = await page.getByRole('row').evaluateAll((all) => all.slice(1).map((row) => [...row.cells].slice(0, 2).map((cell) => cell.textContent.trim())));
  assert.deepEqual(rows, Object.keys(counts).sort().map((label) => [label, String(counts[label])]));
});

test('a renamed label has its new name wherever there are labels', async (t) => {
  const word = 'Tunnel';
  const [one, done] = [await newTicket(`${word} drops at noon`, ['vpn-access', 'network']), await newTicket(`${word} asks for a code`, ['vpn-access'])];
  await patch(done.id, { status: 'closed' });
  const page = await openLabels(t);
  await rename(page, 'vpn-access', ' Remote-Work ', 'remote-work');
  await expect(labelRow(page, 'remote-work')).toContainText('2');

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Tickets', exact: true }).click();
  await expect(labelsIn(ticketRow(page, done.title))).toHaveText(['remote-work']);
  await expect(labelFilter(page).locator('option', { hasText: /^remote-work$/ })).toHaveCount(1);
  await expect(labelFilter(page).locator('option', { hasText: /^vpn-access$/ })).toHaveCount(0);
  await ticketRow(page, done.title).getByRole('link', { name: done.title }).click();
  await expect(labelsIn(page.getByRole('main'))).toHaveText(['remote-work']);

  assert.deepEqual(await labelsOf(one.id), ['network', 'remote-work']);
  assert.deepEqual((await exported(`/api/tickets/export.csv?q=${word}`)).map(({ Labels }) => Labels.split(' ').toSorted()), [['remote-work'], ['network', 'remote-work']]);
});

test('a ticket with both labels of a merge has one of them, once', async (t) => {
  const [both, first, second] = [await newTicket('Plotter one', ['plotters', 'office', 'plotter']), await newTicket('Plotter two', ['plotters']), await newTicket('Plotter three', ['plotter'])];
  const page = await openLabels(t);
  await merge(page, 'plotters', 'plotter');
  await expect(labelRow(page, 'plotter')).toContainText('3');
  assert.deepEqual(await Promise.all([both, first, second].map(({ id }) => labelsOf(id))), [['office', 'plotter'], ['plotter'], ['plotter']]);
});

test('a removed label is off every ticket until somebody writes it anew', async (t) => {
  const [one, two] = [await newTicket('Coffee machine is dirty', ['kitchen', 'hardware']), await newTicket('Dishwasher is full', ['kitchen'])];
  const page = await openLabels(t);
  await remove(page, 'kitchen');
  assert.deepEqual([await labelsOf(one.id), await labelsOf(two.id)], [['hardware'], []]);

  await page.goto(`${app.url}/tickets/${two.id}/edit`);
  await page.getByLabel('Labels', { exact: true }).fill('kitchen');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(labelsIn(page.getByRole('main'))).toHaveText(['kitchen']);
  assert.deepEqual(await labelsOf(one.id), ['hardware']);
});

test('the filter works with the others, and its address lives through every new name', async (t) => {
  const titles = ['Scanner jams', 'Scanner beeps', 'Scanner is slow'];
  const [jams] = await Promise.all([newTicket(titles[0], ['scan'], { priority: 'high' }), newTicket(titles[1], ['scan']), newTicket(titles[2], ['scans'], { priority: 'high' })]);
  const list = await open(t, '/tickets');
  await expect(labelFilter(list).locator('option').first()).toHaveText('Any label');
  await labelFilter(list).selectOption('scan');
  await expect(list.getByRole('navigation', { name: 'Pagination' })).toContainText('· 2 tickets');
  await list.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('High');
  await expect(list.getByRole('navigation', { name: 'Pagination' })).toContainText('· 1 ticket');
  await expect(ticketRow(list, jams.title)).toHaveCount(1);
  const address = new URL(await list.getByRole('link', { name: 'Export CSV' }).getAttribute('href'), app.url);
  const saved = async () => (await exported(`${address.pathname}${address.search}`)).map(({ Title }) => Title).toSorted();
  assert.deepEqual(await saved(), [titles[0]]);

  const page = await openLabels(t);
  await rename(page, 'scan', 'scanning');
  assert.deepEqual(await saved(), [titles[0]]);
  await merge(page, 'scanning', 'scans');
  assert.deepEqual(await saved(), [titles[2], titles[0]]);
  await rename(page, 'scans', 'scanners');
  assert.deepEqual(await saved(), [titles[2], titles[0]]);

  // The list was left open, still filtered by the first name.
  await list.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('Any priority');
  await expect(list.getByRole('navigation', { name: 'Pagination' })).toContainText('· 3 tickets');
  await expect(labelsIn(ticketRow(list, jams.title))).toHaveText(['scanners']);
});

test('an old name stands for the new one in a form that was open and when it is typed', async (t) => {
  const [renamed, merged] = [await newTicket('Router is hot', ['routers', 'cabling']), await newTicket('Router is loud', ['routers', 'router'])];
  const forms = [];
  for (const { id } of [renamed, merged]) {
    const form = await open(t, `/tickets/${id}/edit`);
    await expect(form.getByLabel('Labels', { exact: true })).toHaveValue(/routers/);
    forms.push(form);
  }
  const page = await openLabels(t);
  await merge(page, 'routers', 'router');
  await rename(page, 'router', 'edge-device');
  await forms[0].getByLabel('Labels', { exact: true }).fill('routers, cabling, basement');
  await forms[1].getByLabel('Title', { exact: true }).fill('Router is very loud');
  for (const form of forms) {
    await form.getByRole('button', { name: 'Save changes' }).click();
    await expect(form.getByRole('heading', { level: 1, name: /^(#\d+ )?Router is/ })).toBeVisible();
  }
  assert.deepEqual(await labelsOf(renamed.id), ['basement', 'cabling', 'edge-device']);
  assert.deepEqual(await labelsOf(merged.id), ['edge-device']);

  await writeTicket(page, 'Router blinks', 'router, routers');
  await expect(labelsIn(page.getByRole('main'))).toHaveText(['edge-device']);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Labels', exact: true }).click();
  await expect(labelRow(page, 'edge-device')).toContainText('3');
  await expect(labelRow(page, 'router')).toHaveCount(0);
  await expect(labelRow(page, 'routers')).toHaveCount(0);
});

test('a removed label does not come back with a ticket that was open', async (t) => {
  const [untouched, more] = [await newTicket('Blinds are stuck', ['facade', 'office']), await newTicket('Blinds are bent', ['facade', 'office'])];
  const forms = [];
  for (const { id } of [untouched, more]) {
    const form = await open(t, `/tickets/${id}/edit`);
    await expect(form.getByLabel('Labels', { exact: true })).toHaveValue(/facade/);
    forms.push(form);
  }
  const page = await openLabels(t);
  await remove(page, 'facade');
  await forms[0].getByLabel('Description', { exact: true }).fill('All of them on the south side.');
  await forms[1].getByLabel('Labels', { exact: true }).press('End');
  await forms[1].getByLabel('Labels', { exact: true }).pressSequentially(', south-side');
  for (const form of forms) {
    await form.getByRole('button', { name: 'Save changes' }).click();
    await expect(form.getByRole('heading', { level: 1, name: /^(#\d+ )?Blinds are/ })).toBeVisible();
  }
  assert.equal((await get(`/api/tickets/${untouched.id}`)).description, 'All of them on the south side.');
  assert.deepEqual([await labelsOf(untouched.id), await labelsOf(more.id)], [['office'], ['office', 'south-side']]);
});

test('a label can have a name back', async (t) => {
  const { id, title } = await newTicket('Badge does not open the door', ['badges']);
  const page = await openLabels(t);
  await rename(page, 'badges', 'access-cards');
  await rename(page, 'access-cards', 'doors');
  await rename(page, 'doors', 'badges');
  assert.deepEqual(await labelsOf(id), ['badges']);
  for (const name of ['badges', 'access-cards', 'doors']) {
    assert.deepEqual((await exported(`/api/tickets/export.csv?label=${name}`)).map((row) => [row.Title, row.Labels]), [[title, 'badges']], name);
  }
  await writeTicket(page, 'Card is broken', 'doors');
  await expect(labelsIn(page.getByRole('main'))).toHaveText(['badges']);
});

test('capitals and spaces make no difference in the ticket forms', async (t) => {
  const page = await open(t, '/tickets');
  await writeTicket(page, 'Cannot reach the wiki', ' Wiki , WIKI, Network');
  await expect(labelsIn(page.getByRole('main'))).toHaveCount(2);
  const { items } = await get('/api/tickets?q=wiki');
  assert.deepEqual(items.map(({ labels }) => labels.toSorted()), [['network', 'wiki']]);
});

test('a name that cannot be one or that is taken is refused, and nothing changes', async (t) => {
  const { id } = await newTicket('Chair squeaks', ['chairs', 'desks']);
  const page = await openLabels(t);
  await act(page, 'chairs', 'Rename');
  const field = page.getByLabel('New name', { exact: true });
  for (const [name, message] of [
    ['office chairs', "This can't be a label."],
    ['a-label-that-is-a-bit-long', "This can't be a label."],
    [' Desks', 'There is a label with this name already.'],
  ]) {
    await field.fill(name);
    await save(page);
    await expect(page.getByText(somewhere(message))).toBeVisible();
  }
  assert.deepEqual(await labelsOf(id), ['chairs', 'desks']);
  await page.getByRole('button', { name: /^Cancel/ }).click();
  await expect(labelRow(page, 'chairs')).toHaveCount(1);
  await expect(labelRow(page, 'desks')).toHaveCount(1);
});

test('tidying up is no work on the tickets', async (t) => {
  const tickets = [await newTicket('Phone rings twice', ['phone', 'desk-phone', 'ringing']), await newTicket('Phone is dead', ['ringing'])];
  await patch(tickets[0].id, { labels: ['phone', 'desk-phone', 'ringing', 'reception'] });
  const last = await newTicket('Something newer', []);
  const kept = () => Promise.all(tickets.map(async ({ id }) => [(await get(`/api/tickets/${id}`)).updatedAt, await get(`/api/tickets/${id}/activity`), await get(`/api/outbox?ticketId=${id}`)]));
  const before = await kept();

  const page = await openLabels(t);
  await merge(page, 'desk-phone', 'phone');
  await rename(page, 'phone', 'telephony');
  await remove(page, 'ringing');

  assert.deepEqual(await labelsOf(tickets[0].id), ['reception', 'telephony']);
  assert.deepEqual(await kept(), before);
  assert.equal((await get('/api/tickets?sort=updated')).items[0].id, last.id);
  await page.goto(`${app.url}/tickets/${tickets[0].id}`);
  await expect(page.getByText('changed the labels to phone, desk-phone, ringing, reception')).toBeVisible();
});
