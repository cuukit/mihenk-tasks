// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();

/** Entries in minutes, what was spent, and what the invoice says: each entry's next full quarter, added up. */
const CASES = [
  { entries: [20, 10, 5], spent: '35m', billable: '1h', hours: '1.00' },
  { entries: [15, 30], spent: '45m', billable: '45m', hours: '0.75' },
  { entries: [1, 1, 1, 1, 1], spent: '5m', billable: '1h 15m', hours: '1.25' },
  { entries: [61], spent: '1h 1m', billable: '1h 15m', hours: '1.25' },
];

let made = 0;
async function ticketWith(entries) {
  made += 1;
  const requester = `billing${made}@acme.example`;
  const { body: ticket } = await app.request('POST', '/api/tickets', { body: { title: `Billing case ${made}`, description: 'Time on it.', requester, priority: 'normal' } });
  for (const minutes of entries) await logTime(ticket.id, minutes);
  return ticket;
}

async function logTime(id, minutes) {
  const { status } = await app.request('POST', `/api/tickets/${id}/time`, { body: { duration: `${minutes}m`, date: '2026-03-10' }, headers: { 'X-User-Id': 'u1' } });
  assert.equal(status, 201);
}

test('the ticket and what its requester sees say what the invoice will', async (t) => {
  for (const { entries, spent, billable } of CASES) {
    const ticket = await ticketWith(entries);
    const page = await app.open(t, `/tickets/${ticket.id}`);
    await expect(page.getByText(/^Total: /)).toHaveText(`Total: ${spent} · Billable: ${billable}`);
    await page.getByRole('link', { name: 'what they see' }).click();
    await expect(page.getByText(/^Billable time so far: /)).toHaveText(`Billable time so far: ${billable}`);
  }
});

test('the ticket follows as time is logged and removed', async (t) => {
  const ticket = await ticketWith([20]);
  const page = await app.open(t, `/tickets/${ticket.id}`);
  const total = page.getByText(/^Total: /);
  await expect(total).toHaveText('Total: 20m · Billable: 30m');
  await page.getByLabel('Time spent').fill('5m');
  await page.getByRole('button', { name: 'Log time' }).click();
  await expect(total).toHaveText('Total: 25m · Billable: 45m');
  await page.getByRole('button', { name: /^Remove 20m/ }).click();
  await expect(total).toHaveText('Total: 5m · Billable: 15m');
});

test('the portal, the export and the billing report agree', async () => {
  const report = async () => (await app.request('GET', '/api/reports/billing?month=2026-03')).body.rows;
  for (const { entries, hours } of CASES) {
    const ticket = await ticketWith(entries);
    const invoiced = (await report()).find((row) => row.ticketId === ticket.id).billableMinutes;
    assert.equal((invoiced / 60).toFixed(2), hours);

    const portal = await app.request('GET', `/api/portal/tickets/${ticket.id}`, { headers: { 'X-Requester-Email': ticket.requester } });
    assert.equal(portal.body.billableMinutes, invoiced);

    const csv = (await app.request('GET', `/api/tickets/export.csv?q=${encodeURIComponent(ticket.title)}`)).body;
    const [header, ...rows] = csv.trim().split('\r\n').map((line) => line.split(','));
    const row = rows.find(([id]) => id === String(ticket.id));
    assert.equal(row[header.indexOf('Billable hours')], hours);
    assert.equal(row[header.indexOf('Time spent (min)')], String(entries.reduce((sum, minutes) => sum + minutes, 0)));
  }
});

test('a ticket nobody logged time on costs nothing', async (t) => {
  const ticket = await ticketWith([]);
  const page = await app.open(t, `/tickets/${ticket.id}/requester-view`);
  await expect(page.getByText('Billable time so far: 0m')).toBeVisible();
  const portal = await app.request('GET', `/api/portal/tickets/${ticket.id}`, { headers: { 'X-Requester-Email': ticket.requester } });
  assert.equal(portal.body.billableMinutes, 0);
});
