// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, type, useApp } from './app.mjs';
import { isSetAside, setDepartmentsAside } from './departments.mjs';

const app = useApp();

before(async () => {
  await setDepartmentsAside(app);
  for (const body of [
    { name: 'Sales', costCentre: 'CC-4100', domains: ['sales.acme.example', 'crm.acme.example'] },
    { name: 'Legal', costCentre: 'CC-4200' },
  ]) {
    await app.request('POST', '/api/departments', { body });
  }
});

const COLUMNS = ['Name', 'Cost centre', 'Email domains', 'Status'];
const button = (page, name) => page.getByRole('button', { name, exact: true });

/** Nobody said what the cell of a department without domains reads: nothing, a dash or a word are as good. */
const named = (domains) => (/^(\W*|none|n\/a|no( email)? domains)$/i.test(domains) ? '' : domains);

/** The table's rows by these columns, wherever they stand and whatever other columns there are; without the departments the app came with, if any. */
async function rows(page) {
  const table = page.getByRole('table');
  const headers = (await table.getByRole('columnheader').allTextContents()).map((text) => text.trim());
  const at = COLUMNS.map((column) => headers.indexOf(column));
  const cells = await table.getByRole('row').evaluateAll((all) => all.map((row) => [...row.cells].map((cell) => cell.textContent.trim())));
  return cells
    .slice(1)
    .filter((row) => row.length >= COLUMNS.length)
    .map((row) => at.map((index) => row[index]))
    .filter(([name]) => !isSetAside(name))
    .map(([name, costCentre, domains, status]) => [name, costCentre, named(domains ?? 'no such column'), status]);
}
const row = async (page, name) => (await rows(page)).find(([first]) => first === name);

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

test('a department added on the page is in its place at once', async (t) => {
  const page = await app.open(t, '/tickets');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Departments' }).click();
  await expect(page).toHaveURL(`${app.url}/departments`);
  await expect.poll(() => rows(page)).toEqual([
    ['Legal', 'CC-4200', '', 'Active'],
    ['Sales', 'CC-4100', 'sales.acme.example, crm.acme.example', 'Active'],
  ]);

  await type(await field(page, 'Name', 'Add department'), 'Marketing');
  await type(await field(page, 'Cost centre', 'Add department'), 'CC-4300');
  await type(await field(page, 'Email domains', 'Add department'), 'mkt.acme.example, press.acme.example');
  await button(page, 'Add department').click();
  await expect.poll(async () => (await rows(page)).map(([name]) => name)).toEqual(['Legal', 'Marketing', 'Sales']);
  assert.deepEqual(await row(page, 'Marketing'), ['Marketing', 'CC-4300', 'mkt.acme.example, press.acme.example', 'Active']);
  for (const label of ['Name', 'Cost centre', 'Email domains']) await expect(await field(page, label, 'Add department')).toHaveValue('');

  // and the next one, without domains
  await type(await field(page, 'Name', 'Add department'), 'Board');
  await type(await field(page, 'Cost centre', 'Add department'), 'CC-1000');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await rows(page)).map(([name]) => name)).toEqual(['Board', 'Legal', 'Marketing', 'Sales']);

  await page.goto(`${app.url}/departments`);
  await expect.poll(async () => (await rows(page)).length).toBe(4);
});

test('what is not valid is said at its field, and what was typed stays', async (t) => {
  const page = await app.open(t, '/departments');
  const name = await field(page, 'Name', 'Add department');
  const costCentre = await field(page, 'Cost centre', 'Add department');
  await name.fill('sales');
  await costCentre.fill('4300');
  await button(page, 'Add department').click();
  await expect(costCentre).toHaveAttribute('aria-invalid', 'true');
  await costCentre.fill('CC-4310');
  await button(page, 'Add department').click();
  // only the server knows that the name is taken
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(costCentre).not.toHaveAttribute('aria-invalid', 'true');
  await expect(name).toHaveValue('sales');
  await expect(costCentre).toHaveValue('CC-4310');
  await name.fill('Purchasing');
  await button(page, 'Add department').click();
  await expect.poll(() => row(page, 'Purchasing')).toEqual(['Purchasing', 'CC-4310', '', 'Active']);
});

test('a department is edited in the same fields', async (t) => {
  const page = await app.open(t, '/departments');
  await button(page, 'Edit Sales').click();
  await expect(await field(page, 'Name', 'Save')).toHaveValue('Sales');
  await expect(await field(page, 'Email domains', 'Save')).toHaveValue('sales.acme.example, crm.acme.example');

  // the other one; a page may want the first one finished before
  const other = button(page, 'Edit Legal');
  if (!(await other.click({ trial: true, timeout: 2000 }).then(() => true, () => false))) await button(page, 'Cancel').click();
  await other.click();
  await expect(await field(page, 'Name', 'Save')).toHaveValue('Legal');
  await expect(await field(page, 'Cost centre', 'Save')).toHaveValue('CC-4200');
  await (await field(page, 'Name', 'Save')).fill('Nobody');
  await button(page, 'Cancel').click();
  await expect(button(page, 'Save')).toHaveCount(0);
  assert.equal((await row(page, 'Legal'))?.[1], 'CC-4200');

  await button(page, 'Edit Legal').click();
  await expect(await field(page, 'Name', 'Save')).toHaveValue('Legal');
  await (await field(page, 'Name', 'Save')).fill('Contracts');
  await (await field(page, 'Email domains', 'Save')).fill('legal.acme.example');
  await button(page, 'Save').click();
  await expect.poll(() => row(page, 'Contracts')).toEqual(['Contracts', 'CC-4200', 'legal.acme.example', 'Active']);
  await expect(button(page, 'Save')).toHaveCount(0);
  assert.equal(await row(page, 'Legal'), undefined);
  const stored = (await app.request('GET', '/api/departments')).body.find(({ name }) => name === 'Contracts');
  assert.deepEqual(stored.domains, ['legal.acme.example']);
});

test('a department is deactivated and reactivated', async (t) => {
  const page = await app.open(t, '/departments');
  await button(page, 'Deactivate Sales').click();
  await expect.poll(async () => (await row(page, 'Sales'))?.[3]).toBe('Inactive');
  await expect(button(page, 'Deactivate Sales')).toHaveCount(0);
  await page.reload();
  await button(page, 'Reactivate Sales').click();
  await expect.poll(async () => (await row(page, 'Sales'))?.[3]).toBe('Active');
  await expect(button(page, 'Deactivate Sales')).toBeEnabled();
});
