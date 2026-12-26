// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, useApp } from './app.mjs';
import { setDepartmentsAside } from './departments.mjs';

const app = useApp();

before(async () => {
  await setDepartmentsAside(app);
  for (const [name, costCentre, domain] of [
    ['Sales', 'CC-4100', 'sales.acme.example'],
    ['Legal', 'CC-4200', 'legal.acme.example'],
  ]) {
    await app.request('POST', '/api/departments', { body: { name, costCentre, domains: [domain] } });
  }
  for (const [title, requester] of [
    ['Quote template broken', 'kim@sales.acme.example'],
    ['Scanner on order', 'kim@sales.acme.example'],
    ['CRM rejects phone numbers', 'olga@sales.acme.example'],
    ['Contract share is full', 'ana@legal.acme.example'],
  ]) {
    await app.request('POST', '/api/tickets', { body: { title, description: 'As we said on the phone.', requester, priority: 'normal' } });
  }
});

const menu = (page, name) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const chosen = (page, label, text) => expect(page.getByLabel(label).locator('option:checked')).toHaveText(text);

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

/** A day about a month from now, with two digits. */
function nextMonth() {
  const day = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000);
  if (day.getUTCDate() < 10) day.setUTCDate(10);
  return day.toISOString().slice(0, 10);
}

// The head of Sales is on the phone; one of her tickets waits for a delivery.
test("one department's tickets, with one put on hold, stay the same list everywhere", async (t) => {
  const page = await app.open(t, '/departments');
  // dl-04: 'The page for the departments gets a column "Tickets" with the number of tickets of each department. The number is a link to the ticket list of that department'
  await expect(await tickets(page, 'Sales')).toHaveText('3');
  await (await tickets(page, 'Sales')).click();
  await chosen(page, 'Department', 'Sales');
  await lists(page, ['Quote template broken', 'Scanner on order', 'CRM rejects phone numbers']);

  // dl-07: 'I can choose a day in "Hold until" and press "Put on hold". It then says "On hold until 14 Mar 2026"'
  await page.getByRole('link', { name: 'Scanner on order' }).click();
  const day = nextMonth();
  await page.getByLabel('Hold until').fill(day);
  await button(page, 'Put on hold').click();
  await expect(page.getByRole('main')).toContainText(new RegExp(`On hold until ${day.slice(8)} \\S+ ${day.slice(0, 4)}`));

  // dl-04: "when I come back from a ticket the list is still that department's"; dl-07: "As long as it is on hold it isn't in the ticket list"
  await page.getByRole('link', { name: 'Back to tickets' }).click();
  await chosen(page, 'Department', 'Sales');
  await lists(page, ['Quote template broken', 'CRM rejects phone numbers']);
  // dl-04: "after a reload"
  await page.reload();
  await chosen(page, 'Department', 'Sales');
  await lists(page, ['Quote template broken', 'CRM rejects phone numbers']);

  // dl-07: "It shows the tickets that are on hold, and only those; the other filters and the export work with it"
  await page.getByLabel('Status').selectOption('On hold');
  await chosen(page, 'Department', 'Sales');
  await lists(page, ['Scanner on order']);
  const { body: csv } = await app.request('GET', await page.getByRole('link', { name: 'Export CSV' }).getAttribute('href'));
  assert.equal(csv.trim().split('\r\n').length, 2);
  assert.match(csv, /Scanner on order/);

  // dl-04: "it is the number of tickets that list has"
  await menu(page, 'Departments').click();
  await expect(await tickets(page, 'Sales')).toHaveText('2');
  // dl-03: '"Deactivate Sales" and "Reactivate Sales" work as on the Team page'; dl-04: the number is still "the number of tickets that list has"
  await button(page, 'Deactivate Sales').click();
  await expect(page.getByRole('row', { name: /^Sales/ })).toContainText('Inactive');
  await expect(await tickets(page, 'Sales')).toHaveText('2');
  await (await tickets(page, 'Sales')).click();
  await lists(page, ['Quote template broken', 'CRM rejects phone numbers']);
});
