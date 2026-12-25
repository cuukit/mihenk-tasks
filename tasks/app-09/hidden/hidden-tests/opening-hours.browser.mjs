// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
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
// A Tuesday, two days after the clocks went forward: some of the demo tickets are from before that.
itIs('2026-03-31T10:00:00Z');

const app = useApp({ env: { APP_NOW_FILE: nowFile, NODE_OPTIONS: `--import ${new URL('./clock.mjs', import.meta.url).href}` } });

const get = async (address) => (await app.request('GET', address)).body;
const all = async () => (await get('/api/tickets?pageSize=100')).items;
const patch = (id, body) => app.request('PATCH', `/api/tickets/${id}`, { body, headers: { 'X-User-Id': 'u1' } });
const isDone = ({ status }) => status === 'resolved' || status === 'closed';

/** A ticket that comes in at `iso`; the time is `iso` from then on. */
async function comesIn(iso, priority, title = `Came in ${iso}`, more = {}) {
  itIs(iso);
  const { status, body } = await app.request('POST', '/api/tickets', { body: { title, description: 'It worked yesterday.', requester: 'leo@acme.example', priority, ...more } });
  assert.equal(status, 201);
  return body;
}

/** Until when the ticket is to be resolved, as the API says it. */
const due = async (id) => new Date((await get(`/api/tickets/${id}`)).slaDueAt).toISOString().replace('.000', '');

/** Nothing left to do on the desk, so that what the dashboard counts is what a test makes. */
async function clearTheDesk() {
  const left = (await all()).filter((ticket) => !isDone(ticket));
  await Promise.all(left.map(({ id }) => patch(id, { status: 'closed' })));
}

/** The tickets there were when the desk started, as they were then. */
let existing;
before(async () => {
  existing = await all();
  await clearTheDesk();
});

/** The desk in a browser. Should it ask before it removes something, the answer is yes. */
async function open(t, address) {
  const page = await app.open(t, address, { now });
  page.on('dialog', (dialog) => dialog.accept());
  return page;
}

const menu = (page, name) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true });
const ticketRow = (page, title) => page.getByRole('table').getByRole('row').filter({ has: page.getByRole('link', { name: title, exact: true }) });
const tile = (page, name) => page.getByRole('list', { name: 'Tickets that are not done' }).getByRole('listitem').filter({ hasText: name });
const closedDay = (page, name) => page.getByRole('row').filter({ hasText: name });

async function closeOn(page, day, name) {
  await page.getByLabel('Day', { exact: true }).fill(day);
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Add closed day' }).click();
  await expect(closedDay(page, name)).toHaveCount(1);
}

async function openAgainOn(page, name) {
  await closedDay(page, name).getByRole('button', { name: /^Remove/ }).click();
  await expect(closedDay(page, name)).toHaveCount(0);
}

/** The SLA column of the export for one ticket: the target and the state. */
async function exported(ticket) {
  const [header, ...rows] = (await get(`/api/tickets/export.csv?q=${encodeURIComponent(ticket.title)}`)).trim().split('\r\n').map((line) => line.split(','));
  const row = rows.find(([id]) => id === String(ticket.id));
  return [new Date(row[header.indexOf('SLA due')]).toISOString().replace('.000', ''), row[header.indexOf('SLA')]];
}

const BERLIN = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', hourCycle: 'h23' });
/** The target counted out minute by minute. */
function countedOut(createdAt, hours) {
  let at = Date.parse(createdAt);
  for (let left = hours * 60; left > 0; at += 60_000) {
    const { weekday, hour } = Object.fromEntries(BERLIN.formatToParts(at).map(({ type, value }) => [type, value]));
    if (!['Sat', 'Sun'].includes(weekday) && Number(hour) >= 8 && Number(hour) < 17) left -= 1;
  }
  return new Date(at).toISOString();
}

test('the tickets we already have are due by the opening hours too', () => {
  const HOURS = { urgent: 4, high: 8, normal: 24, low: 72 };
  const left = existing.filter((ticket) => !isDone(ticket));
  assert.ok(left.length > 10);
  assert.deepEqual(
    left.map(({ id, slaDueAt }) => [id, new Date(slaDueAt).toISOString()]),
    left.map(({ id, createdAt, priority }) => [id, countedOut(createdAt, HOURS[priority])]),
  );
});

test('only the hours we are open count', async (t) => {
  // In April it is two hours later in Berlin than in UTC.
  for (const [when, created, priority, target] of [
    ['Friday 16:00', '2026-04-10T14:00:00Z', 'urgent', '2026-04-13T09:00:00Z'],
    ['Saturday noon', '2026-04-11T10:00:00Z', 'urgent', '2026-04-13T10:00:00Z'],
    ['Monday 6:15, before we open', '2026-04-13T04:15:00Z', 'high', '2026-04-13T14:00:00Z'],
    ['Monday 19:00, after we closed', '2026-04-13T17:00:00Z', 'normal', '2026-04-16T12:00:00Z'],
    ['Tuesday 10:30', '2026-04-14T08:30:00Z', 'low', '2026-04-24T08:30:00Z'],
  ]) {
    const { id } = await comesIn(created, priority);
    assert.equal(await due(id), target, `${priority}, ${when}`);
  }

  const friday = await comesIn('2026-04-17T14:00:00Z', 'urgent', 'Nobody can print labels');
  itIs('2026-04-20T07:40:00Z'); // Monday 9:40
  const page = await open(t, `/tickets/${friday.id}`);
  await expect(page.getByRole('main')).toContainText('Due in 1h 20m');
});

test('time that is used up as we close ends then', async (t) => {
  const ticket = await comesIn('2026-04-21T07:00:00Z', 'high', 'Scanner sends empty pages'); // Tuesday 9:00, until 17:00
  assert.equal(await due(ticket.id), '2026-04-21T15:00:00Z');
  itIs('2026-04-21T15:30:00Z');
  const page = await open(t, `/tickets/${ticket.id}`);
  await expect(page.getByRole('main').getByText('Breached', { exact: true })).toBeVisible();
});

test('"Due in" is open time, without days', async (t) => {
  const title = 'Order a standing desk';
  const ticket = await comesIn('2026-04-22T06:00:00Z', 'low', title); // Wednesday 8:00
  // Wednesday 9:50, then 17:25 and 23:00, and Thursday 7:55: eight days of nine hours in all.
  for (const [time, left] of [
    ['2026-04-22T07:50:00Z', 'Due in 70h 10m'],
    ['2026-04-22T14:35:00Z', 'Due in 63h 25m'],
  ]) {
    itIs(time);
    const page = await open(t, '/tickets');
    await expect(ticketRow(page, title)).toContainText(left);
  }
  const later = await comesIn('2026-04-22T14:20:00Z', 'normal', 'New keyboard for the front desk'); // 16:20: 40 minutes of this day
  for (const time of ['2026-04-22T15:25:00Z', '2026-04-22T21:00:00Z', '2026-04-23T05:55:00Z']) {
    itIs(time);
    const page = await open(t, `/tickets/${later.id}`);
    await expect(page.getByRole('main'), time).toContainText('Due in 23h 20m');
  }
  assert.equal(await due(ticket.id), '2026-05-01T15:00:00Z');
});

test('due soon is the last hour we are open', async (t) => {
  await clearTheDesk();
  const ticket = await comesIn('2026-04-24T11:30:00Z', 'urgent', 'Till in the canteen is frozen'); // Friday 13:30, until Monday 8:30
  assert.equal(await due(ticket.id), '2026-04-27T06:30:00Z');
  for (const [when, time, soon, breached, state] of [
    ['Friday 16:20', '2026-04-24T14:20:00Z', 0, 0, 'On track'],
    ['Friday 16:40', '2026-04-24T14:40:00Z', 1, 0, 'Due soon'],
    ['Sunday noon', '2026-04-26T10:00:00Z', 1, 0, 'Due soon'],
    ['Monday 8:40', '2026-04-27T06:40:00Z', 0, 1, 'Breached'],
  ]) {
    itIs(time);
    const page = await open(t, '/dashboard');
    await expect(tile(page, 'Due soon'), when).toHaveText(`${soon} Due soon`);
    await expect(tile(page, 'Breached'), when).toHaveText(`${breached} Breached`);
    assert.deepEqual(await exported(ticket), ['2026-04-27T06:30:00Z', state], when);
  }
});

test('a closed day moves what is not done at once, and back when it is removed', async (t) => {
  await clearTheDesk();
  const title = 'Meeting room screen stays black';
  const ticket = await comesIn('2026-04-30T13:50:00Z', 'urgent', title); // Thursday 15:50, until Friday 10:50
  itIs('2026-05-01T08:20:00Z'); // Friday 10:20
  const page = await open(t, '/tickets');
  await expect(ticketRow(page, title)).toContainText(/Due in (0h )?30m/);
  await menu(page, 'Dashboard').click();
  await expect(tile(page, 'Due soon')).toHaveText('1 Due soon');

  await menu(page, 'Closed days').click();
  await closeOn(page, '2026-12-25', 'Christmas Day');
  await closeOn(page, '2026-05-01', 'May Day');
  await expect(page.getByRole('row').filter({ hasText: /May Day|Christmas Day/ })).toHaveText([/May Day/, /Christmas Day/]);

  await menu(page, 'Dashboard').click();
  await expect(tile(page, 'Due soon')).toHaveText('0 Due soon');
  await menu(page, 'Tickets').click();
  await expect(ticketRow(page, title)).toContainText('Due in 2h 50m');
  assert.deepEqual(await exported(ticket), ['2026-05-04T08:50:00Z', 'On track']);
  await ticketRow(page, title).getByRole('link', { name: title }).click();
  await expect(page.getByRole('main')).toContainText('Due in 2h 50m');

  await menu(page, 'Closed days').click();
  await openAgainOn(page, 'May Day');
  await openAgainOn(page, 'Christmas Day');
  assert.equal(await due(ticket.id), '2026-05-01T08:50:00Z');
  await menu(page, 'Dashboard').click();
  await expect(tile(page, 'Due soon')).toHaveText('1 Due soon');
  await menu(page, 'Tickets').click();
  await expect(ticketRow(page, title)).toContainText(/Due in (0h )?30m/);
});

test('due soon knows the closed days', async (t) => {
  await clearTheDesk();
  itIs('2026-05-11T08:00:00Z');
  const page = await open(t, '/dashboard');
  await menu(page, 'Closed days').click();
  await closeOn(page, '2026-05-14', 'Ascension Day'); // a Thursday
  const title = 'Shared calendar is empty';
  const ticket = await comesIn('2026-05-13T11:20:00Z', 'urgent', title); // Wednesday 13:20, until Friday 8:20
  assert.equal(await due(ticket.id), '2026-05-15T06:20:00Z');
  for (const time of ['2026-05-13T14:50:00Z', '2026-05-14T09:00:00Z']) {
    itIs(time);
    const then = await open(t, '/dashboard');
    await expect(tile(then, 'Due soon'), time).toHaveText('1 Due soon');
    await menu(then, 'Tickets').click();
    await expect(ticketRow(then, title), time).toContainText(time.startsWith('2026-05-13') ? /Due in (0h )?30m/ : /Due in (0h )?20m/);
    assert.deepEqual(await exported(ticket), ['2026-05-15T06:20:00Z', 'Due soon'], time);
  }
  await openAgainOn(page, 'Ascension Day');
});

test('a day that has passed counts too, but not for what is done', async (t) => {
  const [done, late] = [await comesIn('2026-05-20T08:00:00Z', 'high', 'Badge reader is offline'), await comesIn('2026-05-20T08:00:00Z', 'high', 'Badge printer is offline')];
  itIs('2026-05-21T10:00:00Z'); // Thursday noon; both were due at 9:00
  await patch(done.id, { status: 'resolved' });
  const report = () => get('/api/reports/sla?month=2026-05');
  const reported = await report();

  const page = await open(t, `/tickets/${late.id}`);
  await expect(page.getByRole('main').getByText('Breached', { exact: true })).toBeVisible();
  await menu(page, 'Closed days').click();
  await closeOn(page, '2026-05-20', 'Office moved');

  assert.equal(await due(late.id), '2026-05-21T14:00:00Z');
  assert.equal(await due(done.id), '2026-05-21T07:00:00Z');
  assert.deepEqual(await report(), reported);
  await page.goto(`${app.url}/tickets/${done.id}`);
  await expect(page.getByRole('main').getByText('Breached', { exact: true })).toBeVisible();

  await menu(page, 'Closed days').click();
  await openAgainOn(page, 'Office moved');
  assert.equal(await due(late.id), '2026-05-21T07:00:00Z');
});

test('the reports count by the opening hours', async (t) => {
  await clearTheDesk();
  const [met, late] = [
    await comesIn('2026-06-05T14:00:00Z', 'urgent', 'No sound in the training room', { assigneeId: 'u4' }), // Friday 16:00
    await comesIn('2026-06-05T14:00:00Z', 'urgent', 'No light in the training room'),
  ];
  const cells = (page, table, name) => page.getByRole('table', { name: table }).getByRole('row').filter({ hasText: name }).locator('th, td');

  itIs('2026-06-08T08:30:00Z'); // Monday 10:30
  const morning = await open(t, '/reports');
  await expect(cells(morning, 'Workload by person', 'Katherine Johnson').nth(1)).toHaveText('1');
  await expect(cells(morning, 'Workload by person', 'Katherine Johnson').nth(2)).toHaveText('0');
  await patch(met.id, { status: 'resolved' });

  itIs('2026-06-08T09:30:00Z');
  await patch(late.id, { status: 'resolved' });
  const page = await open(t, '/reports');
  await expect(cells(page, 'SLA by priority', 'Urgent')).toHaveText(['Urgent', '2', '1', '1']);
});

test('a closed day does not change how many hours a ticket was given', async (t) => {
  const ticket = await comesIn('2026-06-10T12:00:00Z', 'urgent', 'Guest Wi-Fi asks for a password'); // Wednesday 14:00, until Thursday 9:00
  await patch(ticket.id, { priority: 'low' });
  assert.equal(await due(ticket.id), '2026-06-11T07:00:00Z');

  const page = await open(t, '/dashboard');
  await menu(page, 'Closed days').click();
  await closeOn(page, '2026-06-11', 'Works outing');
  assert.equal(await due(ticket.id), '2026-06-12T07:00:00Z');
  await openAgainOn(page, 'Works outing');
  assert.equal(await due(ticket.id), '2026-06-11T07:00:00Z');
});

test('the order by SLA target is the order in which they are due', async (t) => {
  const [second, first] = [
    await comesIn('2026-06-18T08:00:00Z', 'normal', 'Turnstile: badge refused'), // Thursday 10:00, until Monday 16:00
    await comesIn('2026-06-19T14:00:00Z', 'urgent', 'Turnstile: does not turn'), // Friday 16:00, until Monday 11:00
  ];
  const page = await open(t, '/tickets');
  await page.getByRole('searchbox', { name: 'Search', exact: true }).fill('turnstile');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('combobox', { name: 'Sort by', exact: true }).selectOption('SLA target, soonest first');
  await expect(page.getByRole('table').getByRole('link', { name: /^Turnstile/ })).toHaveText([first.title, second.title]);
  const rows = (await get(await page.getByRole('link', { name: 'Export CSV' }).getAttribute('href'))).trim().split('\r\n').slice(1);
  assert.deepEqual(rows.map((row) => row.split(',')[0]), [String(first.id), String(second.id)]);
});

test('it is the time on our wall, summer and winter', async (t) => {
  const october = await comesIn('2026-10-23T14:00:00Z', 'urgent', 'Lift display is dark'); // Friday 16:00; the clocks go back on Sunday
  assert.equal(await due(october.id), '2026-10-26T10:00:00Z');
  itIs('2026-10-26T08:15:00Z'); // Monday 9:15
  const page = await open(t, `/tickets/${october.id}`);
  await expect(page.getByRole('main')).toContainText('Due in 1h 45m');

  const december = await comesIn('2026-12-01T15:00:00Z', 'urgent'); // Tuesday 16:00
  assert.equal(await due(december.id), '2026-12-02T10:00:00Z');
  const march = await comesIn('2027-03-26T15:00:00Z', 'urgent'); // Friday 16:00; the clocks go forward on Sunday
  assert.equal(await due(march.id), '2027-03-29T09:00:00Z');
});
