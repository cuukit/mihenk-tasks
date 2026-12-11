// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../tests/support/harness.tsx';

let server: TestServer;

afterEach(async () => {
  await server.close();
});

const MINUTE = 60_000;

async function createInOrder(specs: Array<[string, string]>) {
  for (const [title, priority] of specs) {
    await createTicket(server, { title, priority: priority as 'low' });
    server.clock.advance(MINUTE);
  }
}

function titles(res: { body: { items: Array<{ title: string }> } }) {
  return res.body.items.map((ticket) => ticket.title);
}

describe('sort=priority in the API', () => {
  it('lists urgent, high, normal, low, oldest first within a priority, across pages and filters', async () => {
    server = await startServer({ seed: false });
    await createInOrder([
      ['A low', 'low'],
      ['B urgent', 'urgent'],
      ['C normal', 'normal'],
      ['D high', 'high'],
      ['E urgent', 'urgent'],
      ['F low', 'low'],
      ['G high', 'high'],
    ]);

    const all = await apiRequest(server, 'GET', '/api/tickets?sort=priority');
    expect(all.status).toBe(200);
    expect(titles(all)).toEqual(['B urgent', 'E urgent', 'D high', 'G high', 'C normal', 'A low', 'F low']);

    const page2 = await apiRequest(server, 'GET', '/api/tickets?sort=priority&pageSize=3&page=2');
    expect(titles(page2)).toEqual(['G high', 'C normal', 'A low']);
    expect(page2.body.total).toBe(7);

    await apiRequest(server, 'PATCH', '/api/tickets/5', { status: 'closed' });
    const open = await apiRequest(server, 'GET', '/api/tickets?sort=priority&status=open');
    expect(titles(open)).toEqual(['B urgent', 'D high', 'G high', 'C normal', 'A low', 'F low']);
  });

  it('exports the list in the same order', async () => {
    server = await startServer({ seed: false });
    await createInOrder([
      ['A low', 'low'],
      ['B urgent', 'urgent'],
      ['C normal', 'normal'],
      ['D urgent', 'urgent'],
    ]);
    const res = await fetch(`${server.baseUrl}/api/tickets/export.csv?sort=priority`);
    expect(res.status).toBe(200);
    const lines = (await res.text()).trimEnd().split('\r\n').slice(1);
    expect(lines.map((line) => line.split(',')[1])).toEqual(['B urgent', 'D urgent', 'C normal', 'A low']);
  });

  it('keeps the other sort orders and still refuses unknown ones', async () => {
    server = await startServer({ seed: false });
    await createInOrder([
      ['First', 'urgent'],
      ['Second', 'low'],
    ]);
    const newest = await apiRequest(server, 'GET', '/api/tickets?sort=newest');
    expect(titles(newest)).toEqual(['Second', 'First']);
    const bad = await apiRequest(server, 'GET', '/api/tickets?sort=importance');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('validation_failed');
  });
});

describe('sorting by priority in the ticket list', () => {
  function linkTexts() {
    return within(screen.getByRole('table', { name: 'Tickets' }))
      .getAllByRole('link')
      .map((link) => link.textContent);
  }

  it('orders the whole list by priority when chosen under "Sort by"', async () => {
    server = await startServer({ seed: false });
    const lows = Array.from({ length: 21 }, (_, i) => `Low ${String(i + 1).padStart(2, '0')}`);
    await createInOrder([['Oldest urgent', 'urgent'], ...lows.map((title): [string, string] => [title, 'low']), ['Newest high', 'high']]);

    const { user } = renderApp(server);
    await screen.findByRole('table', { name: 'Tickets' });
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText(/Page 2 of 2/);

    await user.selectOptions(screen.getByLabelText('Sort by'), 'Priority, most urgent first');

    await screen.findByText(/Page 1 of 2/);
    await expect.poll(() => linkTexts()[0]).toBe('Oldest urgent');
    expect(linkTexts()).toEqual(['Oldest urgent', 'Newest high', ...lows.slice(0, 18)]);

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText(/Page 2 of 2/);
    await expect.poll(() => linkTexts()).toEqual(lows.slice(18));
  });
});
