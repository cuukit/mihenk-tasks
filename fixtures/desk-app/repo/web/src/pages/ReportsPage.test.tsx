import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../../../tests/support/harness.tsx';

describe('ReportsPage', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  function cells(table: HTMLElement) {
    return within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => [...within(row).queryAllByRole('rowheader'), ...within(row).getAllByRole('cell')].map((cell) => cell.textContent));
  }

  it('shows the SLA, billing and workload of the month chosen', async () => {
    const vpn = await createTicket(server, { title: 'VPN drops', priority: 'urgent', assigneeId: 'u2' });
    await createTicket(server, { title: 'Mouse', priority: 'low', assigneeId: 'u2' });
    await apiRequest(server, 'POST', `/api/tickets/${vpn.id}/time`, { duration: '50m', date: '2026-03-10' }, { userId: 'u2' });
    server.clock.advance(5 * 3_600_000);
    await apiRequest(server, 'PATCH', `/api/tickets/${vpn.id}`, { status: 'resolved' });

    renderApp(server, { path: '/reports' });
    fireEvent.change(await screen.findByLabelText('Month'), { target: { value: '2026-03' } });

    const sla = await screen.findByRole('table', { name: 'SLA by priority' });
    await expect.poll(() => cells(sla)[0]).toEqual(['Urgent', '1', '0', '1']);
    expect(cells(screen.getByRole('table', { name: 'Billable hours by ticket' }))).toEqual([['VPN drops', 'someone@acme.example', '1.00']]);
    expect(screen.getByText('Total billable: 1.00 hours')).toBeInTheDocument();
    const grace = cells(screen.getByRole('table', { name: 'Workload by person' })).find((row) => row[0] === 'Grace Hopper')!;
    expect([grace[0], grace[1], grace[3]]).toEqual(['Grace Hopper', '1', '50m']);
  });

  it('says when nothing was logged', async () => {
    renderApp(server, { path: '/reports' });
    fireEvent.change(await screen.findByLabelText('Month'), { target: { value: '2025-01' } });
    expect(await screen.findByText('No time was logged in this month.')).toBeInTheDocument();
    expect(screen.getByText('Total billable: 0.00 hours')).toBeInTheDocument();
  });
});
