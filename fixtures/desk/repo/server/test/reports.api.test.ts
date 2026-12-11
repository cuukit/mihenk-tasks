import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

const HOUR = 3_600_000;

describe('reports API', () => {
  let api: TestApi;

  beforeEach(async () => {
    api = await startApi();
  });

  afterEach(async () => {
    await api.close();
  });

  async function ticket(fields: Record<string, unknown> = {}): Promise<number> {
    return (await api.request('POST', '/api/tickets', { ...validTicket, ...fields })).body.id;
  }

  it('counts met and breached targets of the tickets resolved in a month, by priority', async () => {
    const quick = await ticket({ priority: 'urgent' });
    const slow = await ticket({ priority: 'urgent' });
    const normal = await ticket({ priority: 'normal' });
    api.clock.advance(2 * HOUR);
    await api.request('PATCH', `/api/tickets/${quick}`, { status: 'resolved' });
    api.clock.advance(3 * HOUR);
    await api.request('PATCH', `/api/tickets/${slow}`, { status: 'closed' });
    await api.request('PATCH', `/api/tickets/${normal}`, { status: 'resolved' });

    const res = await api.request('GET', '/api/reports/sla?month=2026-03');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      month: '2026-03',
      rows: [
        { priority: 'urgent', resolved: 2, met: 1, breached: 1 },
        { priority: 'high', resolved: 0, met: 0, breached: 0 },
        { priority: 'normal', resolved: 1, met: 1, breached: 0 },
        { priority: 'low', resolved: 0, met: 0, breached: 0 },
      ],
    });
    const april = await api.request('GET', '/api/reports/sla?month=2026-04');
    assert.equal(april.body.rows[0].resolved, 0);
  });

  it('bills every time entry rounded up to the quarter hour', async () => {
    const id = await ticket({ title: 'Docking station' });
    for (const duration of ['10m', '10m', '20m']) {
      await api.request('POST', `/api/tickets/${id}/time`, { duration, date: '2026-03-04' });
    }
    await api.request('POST', `/api/tickets/${id}/time`, { duration: '1h', date: '2026-02-27' });

    const res = await api.request('GET', '/api/reports/billing?month=2026-03');
    assert.deepEqual(res.body, {
      month: '2026-03',
      rows: [{ ticketId: id, title: 'Docking station', requester: 'sam@acme.example', billableMinutes: 60 }],
      totalBillableMinutes: 60,
    });
  });

  it('shows the open work of every active person', async () => {
    await ticket({ assigneeId: 'u2' });
    await ticket({ assigneeId: 'u2', priority: 'urgent' });
    const done = await ticket({ assigneeId: 'u3' });
    await api.request('PATCH', `/api/tickets/${done}`, { status: 'resolved' });
    await api.request('PATCH', '/api/users/u4', { active: false });

    const res = await api.request('GET', '/api/reports/workload?month=2026-03');
    assert.deepEqual(
      res.body.rows.map((r: { name: string; open: number }) => [r.name, r.open]),
      [
        ['Ada Lovelace', 0],
        ['Alan Turing', 0],
        ['Grace Hopper', 2],
      ],
    );
  });

  it('refuses a month it cannot read', async () => {
    const res = await api.request('GET', '/api/reports/sla?month=March');
    assert.equal(res.status, 400);
    assert.equal(res.body.error.fields.month, 'Month must look like 2026-03.');
  });
});
