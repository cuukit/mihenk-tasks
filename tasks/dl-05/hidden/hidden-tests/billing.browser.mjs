// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, useApp } from './app.mjs';
import { setDepartmentsAside } from './departments.mjs';

const app = useApp();
const ids = {};

before(async () => {
  await setDepartmentsAside(app);
  for (const [name, costCentre, domain] of [
    ['Sales', 'CC-4100', 'sales.acme.example'],
    ['Legal', 'CC-4200', 'legal.acme.example'],
    ['Quiet', 'CC-4400', 'quiet.acme.example'],
  ]) {
    ids[name] = (await app.request('POST', '/api/departments', { body: { name, costCentre, domains: [domain] } })).body.id;
  }
  const one = await create('kim@sales.acme.example');
  const two = await create('lee@sales.acme.example');
  const legal = await create('ana@legal.acme.example');
  const nobody = await create('max@acme.example');
  await create('sam@quiet.acme.example');
  for (const [id, duration, date] of [
    [one, '10m', '2025-03-01'],
    [one, '5m', '2025-03-31'],
    [two, '40m', '2025-03-14'],
    [nobody, '61m', '2025-03-14'],
    [legal, '1h', '2025-03-02'],
    [legal, '20m', '2025-02-28'],
  ]) {
    const { status } = await app.request('POST', `/api/tickets/${id}/time`, { body: { duration, date }, headers: { 'X-User-Id': 'u1' } });
    assert.equal(status, 201);
  }
  await app.request('PATCH', `/api/departments/${ids.Legal}`, { body: { active: false } });
});

async function create(requester) {
  const { body } = await app.request('POST', '/api/tickets', { body: { title: `For ${requester}`, description: 'Time on it.', requester, priority: 'normal' } });
  return body.id;
}

const report = async (query) => (await app.request('GET', `/api/reports/departments${query}`)).body;
const pick = ({ departmentId, name, costCentre, billableMinutes }) => ({ departmentId, name, costCentre, billableMinutes });
/** The table by its columns: whether its title is a heading, a caption or a label is open. */
const byDepartment = (page) => page.getByRole('table').filter({ has: page.getByRole('columnheader', { name: 'Department', exact: true }) });

async function rows(page) {
  // a line with the total in the table's foot would be one more way to show it
  const all = await byDepartment(page).getByRole('row').evaluateAll((list) => list.filter((row) => !row.closest('tfoot')).map((row) => [...row.cells].map((cell) => cell.textContent.trim())));
  const [header, ...body] = all;
  return body.map((cells) => ['Department', 'Cost centre', 'Billable hours'].map((column) => cells[header.indexOf(column)]));
}

test('the API adds up what each department is billed', async () => {
  const march = await report('?month=2025-03');
  assert.equal(march.month, '2025-03');
  assert.deepEqual(march.rows.map(pick), [
    { departmentId: ids.Legal, name: 'Legal', costCentre: 'CC-4200', billableMinutes: 60 },
    { departmentId: ids.Sales, name: 'Sales', costCentre: 'CC-4100', billableMinutes: 75 },
    { departmentId: null, name: 'No department', costCentre: '', billableMinutes: 75 },
  ]);
  assert.equal(march.totalBillableMinutes, 210);
  const byTicket = (await app.request('GET', '/api/reports/billing?month=2025-03')).body;
  assert.equal(byTicket.totalBillableMinutes, 210);
  assert.deepEqual(Object.keys(byTicket).sort(), ['month', 'rows', 'totalBillableMinutes']);
  assert.deepEqual(Object.keys(byTicket.rows[0]).sort(), ['billableMinutes', 'requester', 'ticketId', 'title']);

  assert.deepEqual(await report('?month=2025-01'), { month: '2025-01', rows: [], totalBillableMinutes: 0 });
  assert.equal((await report('')).month, (await app.request('GET', '/api/reports/billing')).body.month);
  assert.equal((await app.request('GET', '/api/reports/departments?month=2025-13')).status, 400);
});

test('the reports page shows it for the chosen month', async (t) => {
  const page = await app.open(t, '/reports');
  const month = page.getByLabel('Month');
  await month.fill('2025-03');
  await expect.poll(() => rows(page).catch(() => [])).toEqual([
    ['Legal', 'CC-4200', '1.00'],
    ['Sales', 'CC-4100', '1.25'],
    ['No department', '', '1.25'],
  ]);
  await expect(page.getByText('Total billable: 3.50 hours')).toBeVisible();
  await expect(page.getByRole('table', { name: 'Billable hours by ticket' })).toBeVisible();

  await month.fill('2025-02');
  await expect.poll(() => rows(page).catch(() => [])).toEqual([['Legal', 'CC-4200', '0.50']]);
  await month.fill('2025-01');
  await expect(page.getByText('No time was logged in this month.')).toBeVisible();
  await expect(byDepartment(page)).toHaveCount(0);
});
