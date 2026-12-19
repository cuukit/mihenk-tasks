// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderApp } from '../support/harness.tsx';
import { createTicket, logTime, startServer, type TestServer } from './support.ts';

describe('non-billable time on the ticket page', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('is marked in the list and left out of the Billable figure', async () => {
    const ticket = await createTicket(server, { title: 'Printer driver' });
    await logTime(server, ticket.id, { duration: '30m', date: '2026-03-08', note: 'Reinstalled', billable: true }, 'u2');
    await logTime(server, ticket.id, { duration: '1h', date: '2026-03-09', note: 'Undid our update', billable: false }, 'u2');
    renderApp(server, { path: `/tickets/${ticket.id}` });

    const entries = await screen.findByRole('list', { name: 'Time entries' });
    const [billed, unbilled] = within(entries).getAllByRole('listitem');
    expect(billed).toHaveTextContent('Reinstalled');
    expect(billed).not.toHaveTextContent('Not billable');
    expect(unbilled).toHaveTextContent('Undid our update');
    expect(unbilled).toHaveTextContent('Not billable');
    expect(screen.getByText('Total: 1h 30m · Billable: 30m')).toBeInTheDocument();
  });

  it('shows nothing billable when no entry is', async () => {
    const ticket = await createTicket(server);
    await logTime(server, ticket.id, { duration: '45m', date: '2026-03-09', billable: false });
    renderApp(server, { path: `/tickets/${ticket.id}` });
    expect(await screen.findByText('Total: 45m · Billable: 0m')).toBeInTheDocument();
  });
});
