import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, renderApp, startServer, type TestServer } from '../../../tests/support/harness.tsx';

describe('TeamPage', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer();
  });

  afterEach(async () => {
    await server.close();
  });

  it('lists everyone who works or worked on the desk', async () => {
    renderApp(server, { path: '/team' });
    const table = await screen.findByRole('table', { name: 'Team' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
      'Ada Lovelace',
      'Alan Turing',
      'Grace Hopper',
      'Katherine Johnson',
      'Margaret Hamilton',
    ]);
    expect(within(rows[4]).getByText('Left')).toBeInTheDocument();
  });

  it('deactivates someone who leaves and can bring them back', async () => {
    const { user } = renderApp(server, { path: '/team' });
    await user.click(await screen.findByRole('button', { name: 'Deactivate Katherine Johnson' }));
    expect(await screen.findByRole('button', { name: 'Reactivate Katherine Johnson' })).toBeInTheDocument();
    expect((await apiRequest(server, 'GET', '/api/users')).body.find((u: { id: string }) => u.id === 'u4').active).toBe(false);

    await user.click(screen.getByRole('link', { name: 'New ticket' }));
    await screen.findByRole('option', { name: 'Grace Hopper' });
    expect(within(screen.getByLabelText('Assignee')).queryByRole('option', { name: 'Katherine Johnson' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Team' }));
    await user.click(await screen.findByRole('button', { name: 'Reactivate Katherine Johnson' }));
    expect(await screen.findByRole('button', { name: 'Deactivate Katherine Johnson' })).toBeInTheDocument();
  });
});
