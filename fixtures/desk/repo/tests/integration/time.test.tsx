import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../support/harness.tsx';

describe('logging time on a ticket', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('logs time and shows the total and what is billed', async () => {
    const ticket = await createTicket(server, { title: 'Laptop will not charge' });
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}`, userId: 'u2' });

    expect(await screen.findByText('No time logged yet.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Time spent'), '1h 10m');
    const date = screen.getByLabelText('Date');
    await user.clear(date);
    await user.type(date, '2026-03-09');
    await user.type(screen.getByLabelText('Note'), 'Tested the charger');
    await user.click(screen.getByRole('button', { name: 'Log time' }));

    const entries = await screen.findByRole('list', { name: 'Time entries' });
    expect(within(entries).getByRole('listitem')).toHaveTextContent('Grace Hopper · 9 Mar 2026 · 1h 10m · Tested the charger');
    expect(screen.getByText('Total: 1h 10m · Billable: 1h 15m')).toBeInTheDocument();
    expect(screen.getByLabelText('Time spent')).toHaveValue('');

    const stored = await apiRequest(server, 'GET', `/api/tickets/${ticket.id}/time`);
    expect(stored.body.entries).toEqual([expect.objectContaining({ userId: 'u2', minutes: 70, date: '2026-03-09' })]);
    expect(await within(await screen.findByRole('list', { name: 'History' })).findByText(/logged 1h 10m/)).toBeInTheDocument();
  });

  it('says how to write the time when it cannot be read', async () => {
    const ticket = await createTicket(server);
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}` });
    await user.type(await screen.findByLabelText('Time spent'), 'a while');
    await user.click(screen.getByRole('button', { name: 'Log time' }));
    expect(screen.getByLabelText('Time spent')).toHaveAccessibleDescription(
      'For example 1h 30m or 45m Enter the time spent like 1h 30m, 45m or 2h.',
    );
    expect((await apiRequest(server, 'GET', `/api/tickets/${ticket.id}/time`)).body.entries).toEqual([]);
  });

  it('removes your own entry but not other people’s', async () => {
    const ticket = await createTicket(server);
    await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/time`, { duration: '30m', date: '2026-03-10' }, { userId: 'u1' });
    await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/time`, { duration: '45m', date: '2026-03-10' }, { userId: 'u3' });
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}`, userId: 'u1' });

    const entries = await screen.findByRole('list', { name: 'Time entries' });
    expect(within(entries).getAllByRole('button')).toHaveLength(1);
    await user.click(within(entries).getByRole('button', { name: 'Remove 30m on 10 Mar 2026' }));
    await expect.poll(() => screen.queryByText('Total: 45m · Billable: 45m')).toBeInTheDocument();
  });
});
