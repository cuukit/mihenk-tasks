import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

function parse(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < csv.length; i++) {
    const char = csv[i];
    if (quoted) {
      if (char === '"' && csv[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\r' && csv[i + 1] === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else field += char;
  }
  return rows;
}

describe('CSV export', () => {
  let api: TestApi;
  let base: string;

  beforeEach(async () => {
    api = await startApi();
    base = '/api/tickets/export.csv';
  });

  afterEach(async () => {
    await api.close();
  });

  async function exportCsv(query = ''): Promise<{ status: number; text: string; type: string | null; disposition: string | null }> {
    const res = await api.raw('GET', `${base}${query}`);
    return { status: res.status, text: await res.text(), type: res.headers.get('content-type'), disposition: res.headers.get('content-disposition') };
  }

  it('exports every matching ticket as CSV with a header row', async () => {
    await api.request('POST', '/api/tickets', { ...validTicket, title: 'Printer, 2nd floor', assigneeId: 'u2', labels: ['hardware', 'print'] });
    api.clock.advance(60_000);
    await api.request('POST', '/api/tickets', { ...validTicket, title: 'Say "hello" to the VPN', priority: 'urgent' });

    const res = await exportCsv();
    assert.equal(res.status, 200);
    assert.equal(res.type, 'text/csv; charset=utf-8');
    assert.match(res.disposition ?? '', /^attachment; filename="tickets-\d{4}-\d{2}-\d{2}\.csv"$/);
    const rows = parse(res.text);
    assert.deepEqual(rows[0], ['ID', 'Title', 'Status', 'Priority', 'Assignee', 'Requester', 'Labels', 'Created', 'SLA due', 'SLA', 'Time spent (min)', 'Billable hours']);
    assert.deepEqual(rows.slice(1).map((r) => [r[0], r[1], r[2], r[3], r[4], r[6]]), [
      ['2', 'Say "hello" to the VPN', 'Open', 'Urgent', '', ''],
      ['1', 'Printer, 2nd floor', 'Open', 'Normal', 'Grace Hopper', 'hardware print'],
    ]);
    assert.match(res.text, /"Printer, 2nd floor"/);
    assert.match(res.text, /"Say ""hello"" to the VPN"/);
  });

  it('applies the filters and the order of the list, but not its paging', async () => {
    for (let i = 1; i <= 3; i++) {
      await api.request('POST', '/api/tickets', { ...validTicket, title: `Ticket ${i}`, priority: i === 2 ? 'high' : 'low' });
      api.clock.advance(60_000);
    }
    const low = parse((await exportCsv('?priority=low&sort=oldest&page=2&pageSize=1')).text);
    assert.deepEqual(low.slice(1).map((r) => r[1]), ['Ticket 1', 'Ticket 3']);
    const bad = await exportCsv('?status=done');
    assert.equal(bad.status, 400);
  });

  it('adds up the time spent and the billable hours', async () => {
    const id = (await api.request('POST', '/api/tickets', validTicket)).body.id;
    await api.request('POST', `/api/tickets/${id}/time`, { duration: '20m', date: '2026-03-10' });
    await api.request('POST', `/api/tickets/${id}/time`, { duration: '20m', date: '2026-03-10' });
    const rows = parse((await exportCsv()).text);
    assert.deepEqual(rows[1].slice(10), ['40', '0.75']);
  });
});
