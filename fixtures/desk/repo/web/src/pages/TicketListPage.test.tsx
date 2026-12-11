import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderApp, startServer, type TestServer } from '../../../tests/support/harness.tsx';

describe('TicketListPage', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer();
  });

  afterEach(async () => {
    await server.close();
  });

  it('lists the newest tickets first with their status and SLA', async () => {
    renderApp(server);
    const table = await screen.findByRole('table', { name: 'Tickets' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(20);
    const first = rows[0];
    expect(within(first).getByRole('link', { name: 'Printer on the 3rd floor prints blank pages' })).toBeInTheDocument();
    expect(within(first).getByText('Open')).toBeInTheDocument();
    expect(within(first).getByText('Due in 22h')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2 · 24 tickets')).toBeInTheDocument();
  });

  it('moves to the next page', async () => {
    const { user } = renderApp(server);
    await screen.findByRole('table', { name: 'Tickets' });
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Page 2 of 2 · 24 tickets')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Move the office printer to the new subnet' })).toBeInTheDocument();
  });

  it('filters by status', async () => {
    const { user } = renderApp(server);
    await screen.findByRole('table', { name: 'Tickets' });
    await user.selectOptions(screen.getByLabelText('Status'), 'Closed');
    expect(await screen.findByText('Page 1 of 1 · 5 tickets')).toBeInTheDocument();
  });

  it('searches titles and descriptions', async () => {
    const { user } = renderApp(server);
    await screen.findByRole('table', { name: 'Tickets' });
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'wi-fi');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('Page 1 of 1 · 1 ticket')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Wi-Fi drops in meeting room B' })).toBeInTheDocument();
  });

  it('exports what the filters show', async () => {
    const { user } = renderApp(server);
    await screen.findByRole('table', { name: 'Tickets' });
    await user.selectOptions(screen.getByLabelText('Priority'), 'Urgent');
    await user.selectOptions(screen.getByLabelText('Sort by'), 'SLA target, soonest first');
    await screen.findByText('Page 1 of 1 · 4 tickets');
    const link = screen.getByRole('link', { name: 'Export CSV' });
    expect(link).toHaveAttribute('href', `${server.baseUrl}/api/tickets/export.csv?sort=sla&priority=urgent`);
    const csv = await (await fetch(link.getAttribute('href')!)).text();
    expect(csv.trimEnd().split('\r\n')).toHaveLength(5);
  });

  it('says so when nothing matches', async () => {
    const { user } = renderApp(server);
    await screen.findByRole('table', { name: 'Tickets' });
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'no such thing');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('No tickets match these filters.')).toBeInTheDocument();
  });
});
