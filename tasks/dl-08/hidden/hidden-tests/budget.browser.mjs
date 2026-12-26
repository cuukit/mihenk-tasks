// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, useApp } from './app.mjs';
import { setDepartmentsAside } from './departments.mjs';

const app = useApp();
const ids = {};

before(async () => {
  await setDepartmentsAside(app);
  for (const [name, costCentre, monthlyHours, spent] of [
    ['Sales', 'CC-4100', 2, ['2h', '1h', '10m']],
    ['Legal', 'CC-4200', 1, ['45m', '15m']],
    ['Marketing', 'CC-4300', undefined, ['3h']],
    ['Research', 'CC-4400', 10, ['20m']],
  ]) {
    const domain = `${name.toLowerCase()}.acme.example`;
    ids[name] = (await app.request('POST', '/api/departments', { body: { name, costCentre, domains: [domain], monthlyHours } })).body.id;
    const { body } = await app.request('POST', '/api/tickets', { body: { title: `${name} case`, description: 'Time on it.', requester: `kim@${domain}`, priority: 'normal' } });
    for (const duration of spent) await logTime(body.id, duration, '2025-03-10');
    if (name === 'Sales') await logTime(body.id, '2h', '2025-02-10');
  }
  const { body } = await app.request('POST', '/api/tickets', { body: { title: 'Nobody case', description: 'Time on it.', requester: 'max@acme.example', priority: 'normal' } });
  await logTime(body.id, '1h', '2025-03-10');
});

const logTime = (id, duration, date) => app.request('POST', `/api/tickets/${id}/time`, { body: { duration, date }, headers: { 'X-User-Id': 'u1' } });
const stored = async (name) => (await app.request('GET', '/api/departments')).body.find((department) => department.name === name);
const change = (id, body) => app.request('PATCH', `/api/departments/${id}`, { body });

/** One cell of the row that starts with `name`, by its column. */
async function cell(page, name, column) {
  const table = page.getByRole('table').filter({ has: page.getByRole('columnheader', { name: column, exact: true }) });
  await expect(table.getByRole('row', { name: new RegExp(`^${name}`) })).toBeVisible();
  const headers = (await table.getByRole('columnheader').allTextContents()).map((text) => text.trim());
  return table.getByRole('row', { name: new RegExp(`^${name}`) }).locator('th, td').nth(headers.indexOf(column));
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const BUDGET = 'Monthly budget (hours)';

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

test('a budget is given, changed and taken away on the page for the departments', async (t) => {
  const page = await app.open(t, '/departments');
  await expect(await cell(page, 'Sales', 'Monthly budget')).toHaveText('2 h');
  await expect(await cell(page, 'Marketing', 'Monthly budget')).toHaveText('None');

  await (await field(page, 'Name', 'Add department')).fill('Purchasing');
  await (await field(page, 'Cost centre', 'Add department')).fill('CC-4500');
  await (await field(page, BUDGET, 'Add department')).fill('1001');
  await button(page, 'Add department').click();
  // the app's own message, or the browser's for a field that knows its limits
  const budget = await field(page, BUDGET, 'Add department');
  await expect.poll(() => budget.evaluate((input) => input.getAttribute('aria-invalid') === 'true' || !input.validity.valid)).toBe(true);
  assert.equal(await stored('Purchasing'), undefined);
  await (await field(page, BUDGET, 'Add department')).fill('12');
  await button(page, 'Add department').click();
  await expect(await cell(page, 'Purchasing', 'Monthly budget')).toHaveText('12 h');
  await (await field(page, 'Name', 'Add department')).fill('Workshop');
  await (await field(page, 'Cost centre', 'Add department')).fill('CC-4600');
  await button(page, 'Add department').click();
  await expect(await cell(page, 'Workshop', 'Monthly budget')).toHaveText('None');

  // another change leaves the budget alone
  await button(page, 'Deactivate Purchasing').click();
  await expect(button(page, 'Reactivate Purchasing')).toBeVisible();
  await button(page, 'Edit Purchasing').click();
  await expect(await field(page, BUDGET, 'Save')).toHaveValue('12');
  await (await field(page, 'Cost centre', 'Save')).fill('CC-4501');
  await button(page, 'Save').click();
  await expect(await cell(page, 'Purchasing', 'Cost centre')).toHaveText('CC-4501');
  assert.equal((await stored('Purchasing')).monthlyHours, 12);

  await button(page, 'Edit Purchasing').click();
  await (await field(page, BUDGET, 'Save')).fill('');
  await button(page, 'Save').click();
  await expect(await cell(page, 'Purchasing', 'Monthly budget')).toHaveText('None');
  await page.reload();
  await expect(await cell(page, 'Purchasing', 'Monthly budget')).toHaveText('None');
  assert.equal((await stored('Purchasing')).monthlyHours, null);
});

test('the API takes whole hours or none', async () => {
  assert.equal((await stored('Marketing')).monthlyHours, null);
  for (const monthlyHours of [0, -5, 1001, 2.5, 'ten']) {
    const reply = await change(ids.Research, { monthlyHours });
    assert.deepEqual([monthlyHours, reply.status], [monthlyHours, 400]);
    assert.ok(reply.body.error.fields?.monthlyHours, JSON.stringify(reply.body));
  }
  for (const monthlyHours of [1, 1000, 10]) assert.equal((await change(ids.Research, { monthlyHours })).body.monthlyHours, monthlyHours);
  assert.equal((await change(ids.Research, { costCentre: 'CC-4400' })).body.monthlyHours, 10);

  const { rows } = (await app.request('GET', '/api/reports/departments?month=2025-03')).body;
  assert.deepEqual(rows.map(({ name, billableMinutes, budgetMinutes }) => [name, billableMinutes, budgetMinutes]), [
    ['Legal', 60, 60],
    ['Marketing', 180, null],
    ['Research', 30, 600],
    ['Sales', 195, 120],
    ['No department', 60, null],
  ]);
});

test('the report says who used more than agreed, and by how much', async (t) => {
  const page = await app.open(t, '/reports');
  await page.getByLabel('Month').fill('2025-03');
  await expect(await cell(page, 'Sales', 'Budget')).toContainText('2.00');
  const line = (name) => page.getByRole('table').filter({ has: page.getByRole('columnheader', { name: 'Budget', exact: true }) }).getByRole('row', { name: new RegExp(`^${name}`) });
  await expect(line('Sales')).toContainText('Over by 1.25 hours');
  // exactly the budget, less than it, and no budget at all
  await expect(await cell(page, 'Legal', 'Budget')).toHaveText('1.00');
  await expect(await cell(page, 'Research', 'Budget')).toHaveText('10.00');
  await expect(await cell(page, 'Marketing', 'Budget')).toHaveText('None');
  await expect(await cell(page, 'No department', 'Budget')).toHaveText('None');
  await expect(page.getByText(/Over by/)).toHaveCount(1);

  // the month before was within the budget, until the budget changes
  await page.getByLabel('Month').fill('2025-02');
  await expect(line('Legal')).toHaveCount(0);
  await expect(line('Sales')).toContainText('2.00');
  await expect(page.getByText(/Over by/)).toHaveCount(0);
  await change(ids.Sales, { monthlyHours: 1 });
  await page.reload();
  await page.getByLabel('Month').fill('2025-02');
  await expect(line('Sales')).toContainText('Over by 1.00 hours');
  await change(ids.Sales, { monthlyHours: 2 });
});
