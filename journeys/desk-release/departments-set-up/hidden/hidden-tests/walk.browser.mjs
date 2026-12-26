// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { before, test } from 'node:test';
import { expect, type, useApp } from './app.mjs';
import { setDepartmentsAside } from './departments.mjs';
import { exactly } from './quotes.mjs';

const app = useApp();
before(() => setDepartmentsAside(app));

const menu = (page, name) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const row = (page, name) => page.getByRole('row', { name: new RegExp(`^${name}`) });
const shows = (page, department) => expect(page.getByRole('main')).toContainText(new RegExp(`Department\\s*:?\\s*${department}`));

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

/** Opens a ticket the way a person does, from the list. */
async function openTicket(page, title) {
  await menu(page, 'Tickets').click();
  await page.getByRole('table').getByRole('link', { name: title, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
}

// Marta keeps the departments while the desk works with them, in one window that is never loaded again.
test('a department set up on its page is there for the tickets at once, under its new name and after it is closed down', async (t) => {
  const page = await app.open(t, '/tickets/new');
  // dl-02: 'The form for a new ticket has a "Department" field with "By the requester\'s address" chosen at first'
  await expect(page.getByLabel('Department').locator('option:checked')).toHaveText(exactly("By the requester's address"));

  // dl-03: '"Departments" in the main menu opens it'
  await menu(page, 'Departments').click();
  await type(await field(page, 'Name', 'Add department'), 'Marketing');
  await type(await field(page, 'Cost centre', 'Add department'), 'CC-4300');
  await type(await field(page, 'Email domains', 'Add department'), 'mkt.acme.example');
  await button(page, 'Add department').click();
  // dl-03: "The new department is in the table right away"
  await expect(row(page, 'Marketing')).toContainText('CC-4300');

  await menu(page, 'New ticket').click();
  // dl-02: 'then "No department" and the active departments by name'
  await expect(page.getByLabel('Department').getByRole('option', { name: 'Marketing', exact: true })).toBeAttached();
  await page.getByLabel('Title').fill('Banner has the old logo');
  await page.getByLabel('Description').fill('On the landing page.');
  await page.getByLabel('Requester email').fill('lee@mkt.acme.example');
  await button(page, 'Create ticket').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Banner has the old logo' })).toBeVisible();
  // dl-02: "A new ticket gets the department whose domain is the part after the @"; 'The ticket\'s page shows "Department" with its name'
  await shows(page, 'Marketing');

  // dl-03: '"Edit Sales" in the row of Sales opens the same fields with what is there now, with "Save" and "Cancel"'
  await menu(page, 'Departments').click();
  await button(page, 'Edit Marketing').click();
  await (await field(page, 'Name', 'Save')).fill('Brand');
  await button(page, 'Save').click();
  await expect(row(page, 'Brand')).toContainText('CC-4300');
  // dl-02: 'The ticket\'s page shows "Department" with its name'
  await openTicket(page, 'Banner has the old logo');
  await shows(page, 'Brand');

  // dl-03: '"Deactivate Sales" and "Reactivate Sales" work as on the Team page'
  await menu(page, 'Departments').click();
  await button(page, 'Deactivate Brand').click();
  await expect(row(page, 'Brand')).toContainText('Inactive');
  // dl-02: "a ticket that already has one keeps it when the department becomes inactive: the ticket still shows it"
  await openTicket(page, 'Banner has the old logo');
  await shows(page, 'Brand');
  // dl-02: "the active departments by name"
  await menu(page, 'New ticket').click();
  await expect(page.getByLabel('Department').getByRole('option', { name: 'No department', exact: true })).toBeAttached();
  await expect(page.getByLabel('Department').getByRole('option', { name: /^Brand/ })).toHaveCount(0);
});
