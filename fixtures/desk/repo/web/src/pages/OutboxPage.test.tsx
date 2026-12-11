import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTicket, renderApp, startServer, type TestServer } from '../../../tests/support/harness.tsx';

describe('OutboxPage', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('shows the reply that went to the requester', async () => {
    const ticket = await createTicket(server, { title: 'Headset crackles', requester: 'li@acme.example' });
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}` });
    await user.type(await screen.findByLabelText('Comment'), 'New cable is on its way.');
    await user.click(screen.getByRole('button', { name: 'Post comment' }));
    await screen.findByRole('list', { name: 'Comments' });

    await user.click(screen.getByRole('link', { name: 'Outbox' }));
    const email = await screen.findByRole('article', { name: `Re: [#${ticket.id}] Headset crackles` });
    expect(email).toHaveTextContent('to li@acme.example');
    expect(within(email).getByText(/New cable is on its way\./)).toBeInTheDocument();
  });

  it('says when there is nothing', async () => {
    renderApp(server, { path: '/outbox' });
    expect(await screen.findByText('No emails yet.')).toBeInTheDocument();
  });
});
