// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, useApp } from './app.mjs';
import { setDepartmentsAside } from './departments.mjs';

const app = useApp();
const ids = {};

before(async () => {
  await setDepartmentsAside(app);
  await app.request('POST', '/api/departments', { body: { name: 'Sales', costCentre: 'CC-4100', domains: ['sales.acme.example'] } });
  for (const [title, requester] of [
    ['VPN is down', 'kim@sales.acme.example'],
    ['No VPN since nine', 'olga@sales.acme.example'],
    ['Quote template broken', 'kim@sales.acme.example'],
  ]) {
    ids[title] = (await app.request('POST', '/api/tickets', { body: { title, description: 'Since this morning.', requester, priority: 'normal' } })).body.id;
  }
  await app.request('POST', `/api/tickets/${ids['No VPN since nine']}/comments`, { body: { body: 'The gateway does not answer.' }, headers: { 'X-User-Id': 'u2' } });
});

const menu = (page, name) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true });

/** The number in the "Tickets" column of a department, a link. */
async function tickets(page, department) {
  await expect(page.getByRole('row', { name: new RegExp(`^${department}`) })).toBeVisible();
  const headers = (await page.getByRole('columnheader').allTextContents()).map((text) => text.trim());
  return page.getByRole('row', { name: new RegExp(`^${department}`) }).locator('th, td').nth(headers.indexOf('Tickets')).getByRole('link');
}

/** The list has exactly these tickets, in any order. */
async function lists(page, titles) {
  await expect(page.getByText(/^Page 1 of /)).toHaveText(new RegExp(`· ${titles.length} tickets?$`));
  assert.deepEqual((await page.getByRole('table').getByRole('link').allTextContents()).sort(), [...titles].sort());
}

// The VPN is down and Sales wrote twice.
test("a duplicate merged from a department's list is gone from the list and from its number", async (t) => {
  const page = await app.open(t, '/departments');
  // dl-04: 'a column "Tickets" with the number of tickets of each department. The number is a link to the ticket list of that department'
  await expect(await tickets(page, 'Sales')).toHaveText('3');
  await (await tickets(page, 'Sales')).click();
  await lists(page, ['VPN is down', 'No VPN since nine', 'Quote template broken']);

  // dl-06: 'a field "Merge into ticket" for the number of the ticket to keep (with or without the `#`) and a button "Merge". After that I\'m on the page of the ticket that is kept'
  await page.getByRole('link', { name: 'No VPN since nine' }).click();
  await page.getByLabel('Merge into ticket').fill(`#${ids['VPN is down']}`);
  await page.getByRole('button', { name: 'Merge', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'VPN is down' })).toBeVisible();
  // dl-06: "The comments and the time move to the kept ticket"
  await expect(page.getByRole('main')).toContainText('The gateway does not answer.');

  // dl-06: "A merged ticket is out of the way: it isn't in the ticket list"; dl-04: "it is the number of tickets that list has"
  await menu(page, 'Departments').click();
  await expect(await tickets(page, 'Sales')).toHaveText('2');
  await (await tickets(page, 'Sales')).click();
  await lists(page, ['VPN is down', 'Quote template broken']);
  // dl-04: "after a reload … the list is still that department's"
  await page.reload();
  await expect(page.getByLabel('Department').locator('option:checked')).toHaveText('Sales');
  await lists(page, ['VPN is down', 'Quote template broken']);
});
