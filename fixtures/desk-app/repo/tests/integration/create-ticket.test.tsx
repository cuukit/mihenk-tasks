import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, renderApp, startServer, type TestServer } from '../support/harness.tsx';

describe('creating a ticket', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('creates a ticket from the form and finds it in the list', async () => {
    const { user } = renderApp(server, { path: '/tickets/new' });

    await user.type(await screen.findByLabelText('Title'), 'Scanner jams on every page');
    await user.type(screen.getByLabelText('Description'), 'Since the paper delivery on Monday.');
    await user.type(screen.getByLabelText('Requester email'), 'olga@acme.example');
    await user.selectOptions(screen.getByLabelText('Priority'), 'High');
    await user.type(screen.getByLabelText('Labels'), 'hardware, scanner');
    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Scanner jams on every page' })).toBeInTheDocument();
    expect(screen.getByText('Due in 8h')).toBeInTheDocument();

    const stored = await apiRequest(server, 'GET', '/api/tickets/1');
    expect(stored.body).toMatchObject({
      title: 'Scanner jams on every page',
      priority: 'high',
      labels: ['hardware', 'scanner'],
      requester: 'olga@acme.example',
    });

    await user.click(screen.getByRole('link', { name: 'Back to tickets' }));
    const table = await screen.findByRole('table', { name: 'Tickets' });
    const row = within(table).getByRole('row', { name: /Scanner jams on every page/ });
    expect(within(row).getByText('High')).toBeInTheDocument();
  });

  it('edits a ticket and shows the change', async () => {
    const created = await apiRequest(server, 'POST', '/api/tickets', {
      title: 'Mouse double-clicks',
      description: 'Every single click is a double click.',
      requester: 'raj@acme.example',
      priority: 'low',
    });
    const { user } = renderApp(server, { path: `/tickets/${created.body.id}` });

    await user.click(await screen.findByRole('link', { name: 'Edit' }));
    const title = await screen.findByLabelText('Title');
    await user.clear(title);
    await user.type(title, 'Mouse double-clicks on its own');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Mouse double-clicks on its own' })).toBeInTheDocument();
  });
});
