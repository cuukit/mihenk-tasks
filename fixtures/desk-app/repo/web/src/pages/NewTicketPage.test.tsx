import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderApp, startServer, type TestServer } from '../../../tests/support/harness.tsx';

describe('NewTicketPage', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('shows what is missing before sending anything', async () => {
    const { user } = renderApp(server, { path: '/tickets/new' });
    await user.click(await screen.findByRole('button', { name: 'Create ticket' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please fix the errors below.');
    expect(screen.getByLabelText('Title')).toHaveAccessibleDescription('Title is required.');
    expect(screen.getByLabelText('Requester email')).toHaveAccessibleDescription('Requester must be an email address.');
  });

  it('goes back to the list on cancel', async () => {
    const { user } = renderApp(server, { path: '/tickets/new' });
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Tickets' })).toBeInTheDocument();
  });
});
