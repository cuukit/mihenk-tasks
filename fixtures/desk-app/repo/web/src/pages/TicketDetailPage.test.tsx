import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderApp, startServer, type TestServer } from '../../../tests/support/harness.tsx';

describe('TicketDetailPage', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer();
  });

  afterEach(async () => {
    await server.close();
  });

  it('shows the ticket and its comments', async () => {
    renderApp(server, { path: '/tickets/2' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Cannot log in to the VPN from home' })).toBeInTheDocument();
    const comments = await screen.findByRole('list', { name: 'Comments' });
    expect(within(comments).getAllByRole('listitem')).toHaveLength(2);
    expect(within(comments).getByText('Certificate expired on the gateway. Renewing now.')).toBeInTheDocument();
  });

  it('offers only the moves the workflow allows', async () => {
    renderApp(server, { path: '/tickets/13' });
    const actions = await screen.findByRole('group', { name: 'Change status' });
    expect(within(actions).getAllByRole('button').map((b) => b.textContent)).toEqual(['Reopen']);
  });

  it('resolves a ticket', async () => {
    const { user } = renderApp(server, { path: '/tickets/1' });
    await user.click(await screen.findByRole('button', { name: 'Resolve' }));
    const actions = await screen.findByRole('group', { name: 'Change status' });
    expect(await within(actions).findByRole('button', { name: 'Reopen' })).toBeInTheDocument();
    expect(screen.getByText('Met')).toBeInTheDocument();
  });

  it('shows who has the ticket and what happened to it', async () => {
    const { user } = renderApp(server, { path: '/tickets/2' });
    await screen.findByRole('heading', { level: 1, name: 'Cannot log in to the VPN from home' });
    expect(await screen.findByText('Ada Lovelace', { selector: 'dd' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Resolve' }));
    const history = await screen.findByRole('list', { name: 'History' });
    expect(await within(history).findByText(/changed the status from In progress to Resolved/)).toBeInTheDocument();
    expect(within(history).getAllByRole('listitem')[0]).toHaveTextContent('The requester created the ticket');
  });

  it('says when a ticket does not exist', async () => {
    renderApp(server, { path: '/tickets/999' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Ticket 999 was not found.');
  });
});
