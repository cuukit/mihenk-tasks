import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../../../tests/support/harness.tsx';

describe('RequesterViewPage', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('shows the ticket the way the requester sees it', async () => {
    const ticket = await createTicket(server, { title: 'Screen flickers', requester: 'mo@acme.example' });
    await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/comments`, { body: 'Is it the left one?' }, { userId: 'u3' });
    await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/comments`, { body: 'Swapping it today.' }, { userId: 'u3' });
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}` });

    await user.click(await screen.findByRole('link', { name: 'what they see' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'What mo@acme.example sees' })).toBeInTheDocument();
    const page = screen.getByRole('region', { name: 'Portal page' });
    expect(within(page).getByText(/2 replies/)).toBeInTheDocument();
    const replies = within(page).getByRole('list', { name: 'Replies' });
    expect(within(replies).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Is it the left one?'),
      expect.stringContaining('Swapping it today.'),
    ]);
    expect(within(page).queryByText(/can reopen/)).not.toBeInTheDocument();
    expect(within(page).getByText('Billable time so far: 0m')).toBeInTheDocument();
  });

  it('says when the requester can reopen the ticket', async () => {
    const ticket = await createTicket(server, { title: 'Scanner offline' });
    await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}`, { status: 'resolved' });
    renderApp(server, { path: `/tickets/${ticket.id}/requester-view` });
    expect(await screen.findByText('The requester can reopen this ticket from the portal.')).toBeInTheDocument();
    expect(screen.getByText(/Status: Resolved/)).toBeInTheDocument();
  });
});
