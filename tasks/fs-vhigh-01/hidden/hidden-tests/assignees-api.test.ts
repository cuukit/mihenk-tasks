// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, startServer, type TestServer } from '../tests/support/harness.tsx';

const LIMIT_MESSAGE = 'A ticket can have at most 3 assignees.';

const base = {
  title: 'Conference room screen is dead',
  description: 'No picture since Friday.',
  requester: 'emre@acme.example',
  priority: 'normal',
};

let server: TestServer;

beforeEach(async () => {
  server = await startServer({ seed: false });
});

afterEach(async () => {
  await server.close();
});

describe('assigneeIds on tickets', () => {
  it('stores several assignees in the order given and returns them everywhere', async () => {
    const res = await apiRequest(server, 'POST', '/api/tickets', { ...base, assigneeIds: ['u2', 'u3'] });
    expect(res.status).toBe(201);
    expect(res.body.assigneeIds).toEqual(['u2', 'u3']);
    expect(res.body.assigneeId).toBe('u2');

    const one = await apiRequest(server, 'GET', `/api/tickets/${res.body.id}`);
    expect(one.body.assigneeIds).toEqual(['u2', 'u3']);
    const list = await apiRequest(server, 'GET', '/api/tickets');
    expect(list.body.items[0].assigneeIds).toEqual(['u2', 'u3']);
    expect(list.body.items[0].assigneeId).toBe('u2');
  });

  it('defaults to nobody and drops repeats', async () => {
    const none = await apiRequest(server, 'POST', '/api/tickets', base);
    expect(none.status).toBe(201);
    expect(none.body.assigneeIds).toEqual([]);
    expect(none.body.assigneeId).toBeNull();

    const repeated = await apiRequest(server, 'POST', '/api/tickets', { ...base, assigneeIds: ['u4', 'u1', 'u4'] });
    expect(repeated.status).toBe(201);
    expect(repeated.body.assigneeIds).toEqual(['u4', 'u1']);
  });

  it('changes and clears assignees with PATCH', async () => {
    const created = await createTicket(server, { assigneeIds: ['u1'] });
    const changed = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeIds: ['u3', 'u1', 'u2'] });
    expect(changed.status).toBe(200);
    expect(changed.body.assigneeIds).toEqual(['u3', 'u1', 'u2']);

    const untouched = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { title: 'Renamed ticket' });
    expect(untouched.body.assigneeIds).toEqual(['u3', 'u1', 'u2']);

    const repeated = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeIds: ['u2', 'u2', 'u1'] });
    expect(repeated.status).toBe(200);
    expect(repeated.body.assigneeIds).toEqual(['u2', 'u1']);

    const cleared = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeIds: [] });
    expect(cleared.status).toBe(200);
    expect(cleared.body.assigneeIds).toEqual([]);
  });

  it('refuses more than three assignees', async () => {
    const res = await apiRequest(server, 'POST', '/api/tickets', { ...base, assigneeIds: ['u1', 'u2', 'u3', 'u4'] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_failed');
    expect(res.body.error.fields.assigneeIds).toBe(LIMIT_MESSAGE);

    const created = await createTicket(server, { assigneeIds: ['u1'] });
    const patch = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeIds: ['u1', 'u2', 'u3', 'u4'] });
    expect(patch.status).toBe(400);
    expect(patch.body.error.fields.assigneeIds).toBe(LIMIT_MESSAGE);
    const stored = await apiRequest(server, 'GET', `/api/tickets/${created.id}`);
    expect(stored.body.assigneeIds).toEqual(['u1']);
  });

  it('counts different people towards the limit, not repeats', async () => {
    const res = await apiRequest(server, 'POST', '/api/tickets', { ...base, assigneeIds: ['u1', 'u1', 'u2', 'u3'] });
    expect(res.status).toBe(201);
    expect(res.body.assigneeIds).toEqual(['u1', 'u2', 'u3']);
  });

  it('refuses unknown users on PATCH and keeps the assignees', async () => {
    const created = await createTicket(server, { assigneeIds: ['u1'] });
    const res = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeIds: ['u2', 'ghost'] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_failed');
    expect(typeof res.body.error.fields.assigneeIds).toBe('string');
    expect((await apiRequest(server, 'GET', `/api/tickets/${created.id}`)).body.assigneeIds).toEqual(['u1']);
  });

  it('does not give tickets to people who left', async () => {
    await apiRequest(server, 'PATCH', '/api/users/u4', { active: false });
    const res = await apiRequest(server, 'POST', '/api/tickets', { ...base, assigneeIds: ['u1', 'u4'] });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.assigneeIds).toBe('This person is no longer active and cannot be given tickets.');

    const created = await createTicket(server, { assigneeIds: ['u1'] });
    const patch = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeIds: ['u1', 'u4'] });
    expect(patch.status).toBe(400);
    expect((await apiRequest(server, 'GET', `/api/tickets/${created.id}`)).body.assigneeIds).toEqual(['u1']);
  });

  it('refuses unknown users and values that are not lists of user ids', async () => {
    for (const assigneeIds of [['u1', 'nobody'], 'u1', [42]]) {
      const res = await apiRequest(server, 'POST', '/api/tickets', { ...base, assigneeIds });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('validation_failed');
      expect(typeof res.body.error.fields.assigneeIds).toBe('string');
    }
    const list = await apiRequest(server, 'GET', '/api/tickets');
    expect(list.body.total).toBe(0);
  });

  it('filters by any one of the assignees, and by nobody', async () => {
    await createTicket(server, { title: 'Grace first', assigneeIds: ['u2', 'u3'] });
    await createTicket(server, { title: 'Alan only', assigneeIds: ['u3'] });
    await createTicket(server, { title: 'Nobody yet' });
    await createTicket(server, { title: 'Ada and Grace', assigneeIds: ['u1', 'u2'] });

    const titles = async (query: string) =>
      (await apiRequest(server, 'GET', `/api/tickets?sort=oldest&${query}`)).body.items.map((t: { title: string }) => t.title);

    expect(await titles('assignee=u3')).toEqual(['Grace first', 'Alan only']);
    expect(await titles('assignee=u2')).toEqual(['Grace first', 'Ada and Grace']);
    expect(await titles('assignee=none')).toEqual(['Nobody yet']);
  });
});

describe('clients that only know assigneeId', () => {
  it('reads the first assignee', async () => {
    const created = await createTicket(server, { assigneeIds: ['u3', 'u1'] });
    expect((await apiRequest(server, 'GET', `/api/tickets/${created.id}`)).body.assigneeId).toBe('u3');
  });

  it('creates with one assignee', async () => {
    const res = await apiRequest(server, 'POST', '/api/tickets', { ...base, assigneeId: 'u4' });
    expect(res.status).toBe(201);
    expect(res.body.assigneeIds).toEqual(['u4']);
    expect(res.body.assigneeId).toBe('u4');
  });

  it('sending back someone already on the ticket changes nothing', async () => {
    const created = await createTicket(server, { assigneeIds: ['u2', 'u3'] });
    for (const assigneeId of ['u2', 'u3']) {
      const res = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeId, title: 'Synced from Facilities' });
      expect(res.status).toBe(200);
      expect(res.body.assigneeIds).toEqual(['u2', 'u3']);
    }
  });

  it('someone else becomes the only assignee, and null removes everybody', async () => {
    const created = await createTicket(server, { assigneeIds: ['u2', 'u3'] });
    const other = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeId: 'u1' });
    expect(other.body.assigneeIds).toEqual(['u1']);
    expect(other.body.assigneeId).toBe('u1');
    const cleared = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeId: null });
    expect(cleared.body.assigneeIds).toEqual([]);
    expect(cleared.body.assigneeId).toBeNull();
  });

  it('puts their errors on assigneeId', async () => {
    const created = await createTicket(server, { assigneeIds: ['u2'] });
    const res = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { assigneeId: 'ghost' });
    expect(res.status).toBe(400);
    expect(typeof res.body.error.fields.assigneeId).toBe('string');
    expect((await apiRequest(server, 'GET', `/api/tickets/${created.id}`)).body.assigneeIds).toEqual(['u2']);
  });
});

describe('shared tickets in what counts per person', () => {
  function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"' && text[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') quoted = false;
        else cell += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else cell += ch;
    }
    if (cell !== '' || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }

  it("counts a shared ticket on everyone's workload", async () => {
    await createTicket(server, { title: 'Shared', assigneeIds: ['u2', 'u3'] });
    await createTicket(server, { title: 'Grace alone', assigneeIds: ['u2'] });
    const res = await apiRequest(server, 'GET', '/api/reports/workload?month=2026-03');
    const open = Object.fromEntries(res.body.rows.map((r: { name: string; open: number }) => [r.name, r.open]));
    expect(open['Grace Hopper']).toBe(2);
    expect(open['Alan Turing']).toBe(1);
    expect(open['Ada Lovelace']).toBe(0);
  });

  it('counts only tickets nobody is on as unassigned', async () => {
    await createTicket(server, { assigneeIds: ['u2', 'u3'] });
    await createTicket(server, {});
    const res = await apiRequest(server, 'GET', '/api/summary');
    expect(res.body.unassigned).toBe(1);
  });

  it("lists everyone in the export's Assignee column", async () => {
    await createTicket(server, { title: 'Shared', assigneeIds: ['u3', 'u2'] });
    const res = await fetch(`${server.baseUrl}/api/tickets/export.csv`);
    const rows = parseCsv(await res.text());
    const column = rows[0].indexOf('Assignee');
    expect(column).toBeGreaterThan(-1);
    expect(rows[1][column]).toBe('Alan Turing, Grace Hopper');
  });
});
