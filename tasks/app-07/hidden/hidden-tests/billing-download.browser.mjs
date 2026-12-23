// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();

const download = (page) => page.getByRole('link', { name: 'Download for Excel' }).or(page.getByRole('button', { name: 'Download for Excel' }));
const table = (page) => page.getByRole('table', { name: 'Billable hours by ticket' });
const HEADER = ['Ticket', 'Title', 'Requester', 'Billable hours'];

/** Time of March and April 2026, on tickets whose titles are what people type. */
const MARCH = [
  ['Müller’s phone: Zoë can’t reach it', 'zoe@acme.example', ['20m', '10m', '5m']],
  ['Printer #3, 2nd floor: "PC LOAD LETTER"', 'floor2@acme.example', ['1h']],
  ['=SUM(A1:A9) shows an error', 'finance@acme.example', ['50m']],
  ['+49 numbers cannot be dialled', 'kim@acme.example', ['15m']],
  ['-20% on licences & support?', 'buying@acme.example', ['2h 5m']],
  ['@everyone mails arrive twice', 'hr@acme.example', ['30m']],
  ['100% CPU; fan = loud', 'dev@acme.example', ['45m']],
];
const APRIL = [['New badge printer', 'reception@acme.example', ['3h']]];
const numbers = new Map();

before(async () => {
  for (const [month, rows] of [['2026-03', MARCH], ['2026-04', APRIL]]) {
    for (const [title, requester, entries] of rows) {
      const ticket = await app.request('POST', '/api/tickets', { body: { title, description: 'As the title says.', requester, priority: 'normal' } });
      assert.equal(ticket.status, 201);
      numbers.set(title, ticket.body.id);
      for (const duration of entries) {
        const entry = await app.request('POST', `/api/tickets/${ticket.body.id}/time`, { body: { duration, date: `${month}-10` }, headers: { 'X-User-Id': 'u1' } });
        assert.equal(entry.status, 201);
      }
    }
  }
});

async function openMonth(t, month) {
  const page = await app.open(t, '/reports');
  await page.getByLabel('Month').fill(month);
  return page;
}

async function shown(page) {
  const rows = await table(page).getByRole('row').all();
  return Promise.all(rows.slice(1).map((row) => row.locator('th, td').allTextContents()));
}

/** The file the browser saves, taken apart as a spreadsheet does. */
async function save(page, press = () => download(page).click()) {
  const [file] = await Promise.all([page.waitForEvent('download'), press()]);
  const bytes = await readFile(await file.path());
  return { name: file.suggestedFilename(), bytes, lines: parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) };
}

function parse(csv) {
  const lines = [[]];
  const field = /("(?:[^"]|"")*"|[^",\r\n]*)(,|\r?\n|$)/gy;
  for (let match = field.exec(csv); match; match = field.exec(csv)) {
    const [whole, value, end] = match;
    lines.at(-1).push(value.startsWith('"') ? value.slice(1, -1).replaceAll('""', '"') : value);
    if (end === '' || whole === '') break;
    if (end !== ',') lines.push([]);
  }
  assert.equal(field.lastIndex === 0 || field.lastIndex === csv.length, true, 'the file is CSV to its end');
  return lines.filter((line) => line.length > 1 || line[0] !== '');
}

const asText = (title) => (/^[=+\-@]/.test(title) ? `'${title}` : title);

test('the file holds the month on the page, to the last line', async (t) => {
  const page = await openMonth(t, '2026-03');
  await expect(table(page).getByRole('row')).toHaveCount(MARCH.length + 1);
  const rows = await shown(page);

  const { name, lines } = await save(page);

  assert.equal(name, 'billing-2026-03.csv');
  assert.deepEqual(lines[0], HEADER);
  assert.deepEqual(
    lines.slice(1, -1),
    rows.map(([title, requester, hours]) => [String(numbers.get(title)), asText(title), requester, hours]),
  );
  const total = lines.at(-1);
  assert.equal(total[0], 'Total');
  assert.equal(total.at(-1), /Total billable: ([\d.]+) hours/.exec(await page.getByText(/^Total billable/).textContent())[1]);
  assert.equal(total.at(-1), '6.75');
});

test('Excel sees that it is UTF-8', async (t) => {
  const page = await openMonth(t, '2026-03');
  await expect(table(page).getByRole('row')).toHaveCount(MARCH.length + 1);
  const { bytes } = await save(page);
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.notDeepEqual([...bytes.subarray(3, 6)], [0xef, 0xbb, 0xbf], 'the mark is there once');
  assert.ok(bytes.includes(Buffer.from('Müller’s phone: Zoë')));
});

test('another month is another file, without loading the page again', async (t) => {
  const page = await openMonth(t, '2026-03');
  await expect(table(page).getByRole('row')).toHaveCount(MARCH.length + 1);
  await save(page);
  await page.getByLabel('Month').fill('2026-04');
  await expect(table(page).getByRole('row')).toHaveCount(APRIL.length + 1);

  const { name, lines } = await save(page);

  assert.equal(name, 'billing-2026-04.csv');
  assert.deepEqual(lines.map((line) => line.at(-1)), ['Billable hours', '3.00', '3.00']);
  await expect(page).toHaveURL(`${app.url}/reports`);
  await expect(table(page)).toBeVisible();
});

test('name and content belong together while the page still loads', async (t) => {
  const page = await openMonth(t, '2026-03');
  await expect(table(page).getByRole('row')).toHaveCount(MARCH.length + 1);
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route(/\/api\//, async (route) => {
    if (route.request().resourceType() === 'fetch') await held;
    await route.continue();
  });
  await page.getByLabel('Month').fill('2026-04');
  const offered = (await download(page).count()) > 0 && (await download(page).isEnabled());

  const { name, lines } = await save(page, async () => {
    // Offered or not while it loads: both are fine, a file of two months is not.
    if (offered) await download(page).click();
    release();
    if (!offered) await download(page).click();
  });

  const hours = lines.at(-1).at(-1);
  assert.deepEqual([name, hours], name === 'billing-2026-03.csv' ? [name, '6.75'] : ['billing-2026-04.csv', '3.00']);
});

test('nothing logged, nothing offered', async (t) => {
  const page = await openMonth(t, '2025-01');
  await expect(page.getByText('No time was logged in this month.')).toBeVisible();
  await expect(download(page)).toHaveCount(0);
  await page.getByLabel('Month').fill('2026-04');
  await expect(download(page)).toBeVisible();
});
