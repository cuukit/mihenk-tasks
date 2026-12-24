// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { expect, useApp } from './app.mjs';

const folder = mkdtempSync(path.join(tmpdir(), 'desk-clock-'));
const nowFile = path.join(folder, 'now');
after(() => rmSync(folder, { recursive: true, force: true }));

let now;
/** The time everywhere, on the server and in the browsers opened from then on; it stands still until it is set again. */
const itIs = (iso) => {
  now = iso;
  writeFileSync(nowFile, iso);
};
itIs('2026-03-10T12:00:00Z');

const app = useApp({ env: { APP_NOW_FILE: nowFile, NODE_OPTIONS: `--import ${new URL('./clock.mjs', import.meta.url).href}` } });

async function create(title) {
  const { body } = await app.request('POST', '/api/tickets', { body: { title, description: 'A part is on order.', requester: 'leo@acme.example', priority: 'normal' } });
  return body;
}
const patch = (id, body) => app.request('PATCH', `/api/tickets/${id}`, { body, headers: { 'X-User-Id': 'u1' } });
const get = async (address) => (await app.request('GET', address)).body;
const ids = async (query) => (await get(`/api/tickets?${query}`)).items.map(({ id }) => id);

const field = (page) => page.getByLabel('Hold until');
const button = (page, name) => page.getByRole('button', { name, exact: true });
/** What cannot be done is not offered, or cannot be pressed: either is right. */
const cannot = (page, name) => expect(page.getByRole('button', { name, exact: true, disabled: false })).toHaveCount(0);
const history = (page) => page.getByRole('list', { name: 'History' });
const row = (page, title) => page.getByRole('table').getByRole('link', { name: title, exact: true });

test('a ticket is put on hold, found again and taken off hold', async (t) => {
  itIs('2026-03-10T12:00:00Z');
  const ticket = await create('Docking station ordered');
  const page = await app.open(t, `/tickets/${ticket.id}`, { now });
  await field(page).fill('2026-03-14');
  await button(page, 'Put on hold').click();
  await expect(page.getByRole('main')).toContainText('On hold until 14 Mar 2026');
  await expect(history(page)).toContainText('put the ticket on hold until 14 Mar 2026');

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Tickets', exact: true }).click();
  await expect(row(page, 'Printer on the 3rd floor prints blank pages')).toBeVisible();
  await expect(row(page, 'Docking station ordered')).toHaveCount(0);
  const status = page.getByLabel('Status');
  assert.equal((await status.getByRole('option').allTextContents()).at(-1), 'On hold');
  await status.selectOption('On hold');
  await expect(page.getByText(/^Page 1 of /)).toHaveText('Page 1 of 1 · 1 ticket');
  const exported = await get(await page.getByRole('link', { name: 'Export CSV' }).getAttribute('href'));
  assert.equal(exported.trim().split('\r\n').length, 2);
  await page.getByLabel('Priority').selectOption('Urgent');
  await expect(row(page, 'Docking station ordered')).toHaveCount(0);
  await page.getByLabel('Priority').selectOption('Normal');
  await row(page, 'Docking station ordered').click();

  await button(page, 'Take off hold').click();
  await expect(field(page)).toBeVisible();
  await expect(history(page)).toContainText('took the ticket off hold');
  await page.reload();
  await expect(field(page)).toBeVisible();
  assert.equal((await get(`/api/tickets/${ticket.id}`)).holdUntil, null);
  assert.deepEqual(await ids('q=Docking%20station'), [ticket.id]);
});

test('it is back on its day, from midnight UTC on', async (t) => {
  itIs('2026-03-10T12:00:00Z');
  const before = await get('/api/summary');
  const ticket = await create('Waiting for the electrician');
  assert.equal((await get('/api/summary')).open, before.open + 1);
  await patch(ticket.id, { holdUntil: '2026-03-12' });
  assert.equal((await get('/api/summary')).open, before.open);
  const csv = async () => (await get('/api/tickets/export.csv?q=electrician')).trim().split('\r\n').length - 1;
  assert.equal(await csv(), 0);

  itIs('2026-03-11T23:59:30Z');
  assert.deepEqual(await ids('q=electrician'), []);
  assert.deepEqual(await ids('status=on_hold&q=electrician'), [ticket.id]);
  itIs('2026-03-12T00:00:05Z');
  assert.deepEqual(await ids('q=electrician'), [ticket.id]);
  assert.deepEqual(await ids('status=on_hold&q=electrician'), []);
  assert.equal(await csv(), 1);
  assert.equal((await get(`/api/tickets/${ticket.id}`)).holdUntil, null);
  const page = await app.open(t, `/tickets/${ticket.id}`, { now });
  await expect(field(page)).toBeVisible();
  await cannot(page, 'Take off hold');
});

test('only resolving, closing or its day ends a hold', async (t) => {
  itIs('2026-03-10T12:00:00Z');
  const ticket = await create('Desk to be moved');
  await patch(ticket.id, { status: 'in_progress' });
  const { body: held } = await patch(ticket.id, { holdUntil: '2026-03-20' });
  assert.deepEqual([held.holdUntil, held.status, held.slaDueAt], ['2026-03-20', 'in_progress', ticket.slaDueAt]);

  const page = await app.open(t, `/tickets/${ticket.id}`, { now });
  await page.getByRole('textbox', { name: 'Comment', exact: true }).fill('The movers come on the 20th.');
  await button(page, 'Post comment').click();
  await expect(page.getByRole('main')).toContainText('The movers come on the 20th.');
  await page.getByRole('link', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Title').fill('Two desks to be moved');
  await button(page, 'Save changes').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Two desks to be moved' })).toBeVisible();
  await expect(page.getByRole('main')).toContainText('On hold until 20 Mar 2026');
  assert.deepEqual(await ids('status=on_hold&q=desks'), [ticket.id]);

  await button(page, 'Resolve').click();
  await expect(button(page, 'Reopen')).toBeVisible();
  await cannot(page, 'Put on hold');
  await cannot(page, 'Take off hold');
  assert.deepEqual(await ids('q=desks'), [ticket.id]);
  await button(page, 'Reopen').click();
  await expect(field(page)).toBeVisible();
  assert.equal((await get(`/api/tickets/${ticket.id}`)).holdUntil, null);
});

test('the day has to be after today', async (t) => {
  itIs('2026-03-10T23:30:00Z');
  const ticket = await create('Badge for the new starter');
  for (const holdUntil of ['2026-03-10', '2026-03-09', '2026-02-30', 'Tuesday']) {
    const reply = await patch(ticket.id, { holdUntil });
    assert.deepEqual([holdUntil, reply.status, reply.body.error?.code], [holdUntil, 400, 'validation_failed']);
    assert.ok(reply.body.error.fields?.holdUntil, JSON.stringify(reply.body));
  }
  const page = await app.open(t, `/tickets/${ticket.id}`, { now });
  await field(page).fill('2026-03-10');
  await button(page, 'Put on hold').click();
  // the app's own message, or the browser's for a field that knows its first day
  await expect.poll(() => field(page).evaluate((input) => input.getAttribute('aria-invalid') === 'true' || !input.validity.valid)).toBe(true);
  assert.equal((await get(`/api/tickets/${ticket.id}`)).holdUntil, null);
  await field(page).fill('2026-03-11');
  await button(page, 'Put on hold').click();
  await expect(page.getByRole('main')).toContainText('On hold until 11 Mar 2026');
});
