import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTicket, renderApp, startServer, type TestServer } from '../../../tests/support/harness.tsx';

describe('DashboardPage', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer();
  });

  afterEach(async () => {
    await server.close();
  });

  async function tiles() {
    const list = await screen.findByRole('list', { name: 'Tickets that are not done' });
    return within(list)
      .getAllByRole('listitem')
      .map((item) => item.textContent);
  }

  it('counts the work that is not done', async () => {
    renderApp(server, { path: '/dashboard' });
    expect(await tiles()).toEqual(['11 Open', '3 In progress', '5 Unassigned', '1 Due soon', '6 Breached']);
  });

  it('shows new tickets after a refresh', async () => {
    const { user } = renderApp(server, { path: '/dashboard' });
    expect((await tiles())[0]).toBe('11 Open');
    await createTicket(server, { title: 'One more' });
    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    await expect.poll(async () => (await tiles())[0]).toBe('12 Open');
  });
});
