// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { before, test } from 'node:test';
import { expect, useApp } from './app.mjs';
import { setDepartmentsAside } from './departments.mjs';

const app = useApp();
const ids = {};

before(async () => {
  await setDepartmentsAside(app);
  for (const [name, costCentre, monthlyHours, title, duration] of [
    ['Sales', 'CC-4100', 2, 'CRM login fails', '1h 45m'],
    ['Legal', 'CC-4200', null, 'Login to the CRM fails', '40m'],
  ]) {
    const domain = `${name.toLowerCase()}.acme.example`;
    await app.request('POST', '/api/departments', { body: { name, costCentre, domains: [domain], monthlyHours } });
    const { body } = await app.request('POST', '/api/tickets', { body: { title, description: 'Since the update.', requester: `kim@${domain}`, priority: 'normal' } });
    ids[title] = body.id;
    await app.request('POST', `/api/tickets/${body.id}/time`, { body: { duration, date: '2025-03-10' }, headers: { 'X-User-Id': 'u1' } });
  }
});

const menu = (page, name) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
/** A department's line in the billing, in the table that has the column "Department". */
const line = (page, name) => page.getByRole('table').filter({ has: page.getByRole('columnheader', { name: 'Department', exact: true }) }).getByRole('row', { name: new RegExp(`^${name}`) });

/** The field with this label in the same form as the button: a page may show the form for adding one and the one for editing at once. */
async function field(page, label, buttonName) {
  await expect(button(page, buttonName)).toBeVisible();
  const candidates = page.getByLabel(label, { exact: true });
  await expect(candidates.first()).toBeVisible();
  const target = await button(page, buttonName).elementHandle();
  const depths = await candidates.evaluateAll((all, near) => all.map((element) => {
    let shared = near;
    while (!shared.contains(element)) shared = shared.parentElement;
    let depth = 0;
    for (let node = shared; node; node = node.parentElement) depth += 1;
    return depth;
  }), target);
  return candidates.nth(depths.indexOf(Math.max(...depths)));
}

async function report(page) {
  await menu(page, 'Reports').click();
  await page.getByLabel('Month').fill('2025-03');
}

// The first of the month: Finance reads the billing, and one ticket turns out to be another one's duplicate.
test('merging a duplicate moves its hours to the department that pays, and its budget says so', async (t) => {
  const page = await app.open(t, '/tickets');
  await report(page);
  // dl-05: 'a second table, "Billable hours by department", with "Department", "Cost centre" and "Billable hours"'
  await expect(line(page, 'Sales')).toContainText('1.75');
  await expect(line(page, 'Legal')).toContainText('0.75');
  // dl-08: "When a department has used more than its budget in that month, the line also says by how much"
  await expect(page.getByText(/Over by/)).toHaveCount(0);

  await page.getByRole('table', { name: 'Billable hours by ticket' }).getByRole('link', { name: 'Login to the CRM fails' }).click();
  await page.getByLabel('Merge into ticket').fill(`#${ids['CRM login fails']}`);
  await button(page, 'Merge').click();
  await expect(page.getByRole('heading', { level: 1, name: 'CRM login fails' })).toBeVisible();

  await report(page);
  // dl-06: "The comments and the time move to the kept ticket. Each stays as it is: … for which day"; dl-08: '"Over by 1.25 hours"'
  await expect(line(page, 'Sales')).toContainText('2.50');
  await expect(line(page, 'Sales')).toContainText('Over by 0.50 hours');
  // dl-05: "It has the departments that time was logged for in that month"
  await expect(line(page, 'Legal')).toHaveCount(0);
  // dl-05: "The hours add up to the total below"
  await expect(page.getByText(/Total billable:/)).toContainText('2.50');

  // dl-08: 'the form for adding one and the one for editing it get a field "Monthly budget (hours)"'
  await menu(page, 'Departments').click();
  await button(page, 'Edit Sales').click();
  await (await field(page, 'Monthly budget (hours)', 'Save')).fill('3');
  await button(page, 'Save').click();
  // dl-08: 'the table a column "Monthly budget" with "10 h"'
  await expect(page.getByRole('row', { name: /^Sales/ })).toContainText('3 h');
  // dl-08: "changing it changes what the report says about earlier months too"
  await report(page);
  await expect(line(page, 'Sales')).toContainText('3.00');
  await expect(page.getByText(/Over by/)).toHaveCount(0);
  await page.reload();
  await page.getByLabel('Month').fill('2025-03');
  await expect(line(page, 'Sales')).toContainText('2.50');
  await expect(page.getByText(/Over by/)).toHaveCount(0);
});
