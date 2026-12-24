// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();
const ids = {};

before(async () => {
  for (const title of ['Docking stations missing', 'Where is my docking station?']) {
    ids[title] = (await app.request('POST', '/api/tickets', { body: { title, description: 'It was ordered in the spring.', requester: 'leo@acme.example', priority: 'normal' } })).body.id;
  }
});

const button = (page, name) => page.getByRole('button', { name, exact: true });
/** What cannot be done is not offered, or cannot be pressed: either is right. */
const cannot = (page, name) => expect(page.getByRole('button', { name, exact: true, disabled: false })).toHaveCount(0);
const main = (page) => page.getByRole('main');

/** A day about a month from now, with two digits. */
function nextMonth() {
  const day = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000);
  if (day.getUTCDate() < 10) day.setUTCDate(10);
  return day.toISOString().slice(0, 10);
}

// Two tickets wait for the same delivery, until somebody sees that they are one.
test('two tickets on hold are merged: one still waits, the other is done with', async (t) => {
  const [kept, duplicate] = [ids['Docking stations missing'], ids['Where is my docking station?']];
  const day = nextMonth();
  const onHold = new RegExp(`On hold until ${day.slice(8)} \\S+ ${day.slice(0, 4)}`);
  const page = await app.open(t, `/tickets/${kept}`);
  for (const id of [kept, duplicate]) {
    await page.goto(`${app.url}/tickets/${id}`);
    // dl-07: 'I can choose a day in "Hold until" and press "Put on hold". It then says "On hold until 14 Mar 2026"'
    await page.getByLabel('Hold until').fill(day);
    await button(page, 'Put on hold').click();
    await expect(main(page)).toContainText(onHold);
  }

  // dl-06: 'a field "Merge into ticket" … and a button "Merge". After that I\'m on the page of the ticket that is kept'
  await page.getByLabel('Merge into ticket').fill(String(kept));
  await button(page, 'Merge').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Docking stations missing' })).toBeVisible();
  // dl-06: "Nothing else of the kept ticket changes"; dl-07: "Whatever else happens to it doesn't [end its hold]"
  await expect(main(page)).toContainText(onHold);

  // dl-07: "It shows the tickets that are on hold, and only those"; dl-06: "it isn't in the ticket list"
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Tickets', exact: true }).click();
  await page.getByLabel('Status').selectOption('On hold');
  await expect(page.getByText(/^Page 1 of /)).toHaveText('Page 1 of 1 · 1 ticket');
  await expect(page.getByRole('table').getByRole('link', { name: 'Docking stations missing' })).toBeVisible();

  // dl-06: "The duplicate is closed. Its page says "Merged into #12" … and nothing can be done with it any more: no change"
  await page.goto(`${app.url}/tickets/${duplicate}`);
  await expect(main(page)).toContainText(`Merged into #${kept}`);
  await cannot(page, 'Put on hold');
  await cannot(page, 'Take off hold');
  await expect(main(page)).not.toContainText('On hold until');
  // dl-07: "Resolving or closing a ticket ends its hold"
  assert.equal((await app.request('GET', `/api/tickets/${duplicate}`)).body.holdUntil, null);
  // dl-06: "The API answers `invalid_transition` (409)"; dl-07: "It is changed with `PATCH /api/tickets/:id`"
  const reply = await app.request('PATCH', `/api/tickets/${duplicate}`, { body: { holdUntil: day } });
  assert.deepEqual([reply.status, reply.body.error?.code], [409, 'invalid_transition']);
});
