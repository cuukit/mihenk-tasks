// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderApp } from '../support/harness.tsx';
import { createTicket, entriesOf, startServer, type TestServer } from './support.ts';

describe('the Billable box of the Log time form', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  async function fill(user: ReturnType<typeof renderApp>['user'], duration: string) {
    await user.type(screen.getByLabelText('Time spent'), duration);
    const date = screen.getByLabelText('Date');
    await user.clear(date);
    await user.type(date, '2026-03-09');
  }

  it('is ticked by default, logs non-billable time when unticked, and is ticked again afterwards', async () => {
    const ticket = await createTicket(server, { title: 'Laptop will not charge' });
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}`, userId: 'u2' });

    const box = await screen.findByRole('checkbox', { name: 'Billable' });
    expect(box).toBeChecked();

    await fill(user, '45m');
    await user.click(box);
    expect(box).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Log time' }));

    await expect.poll(async () => (await entriesOf(server, ticket.id)).length).toBe(1);
    expect(await entriesOf(server, ticket.id)).toEqual([expect.objectContaining({ minutes: 45, billable: false })]);
    await expect.poll(() => (screen.getByRole('checkbox', { name: 'Billable' }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByLabelText('Time spent')).toHaveValue('');

    await fill(user, '30m');
    await user.click(screen.getByRole('button', { name: 'Log time' }));
    await expect.poll(async () => (await entriesOf(server, ticket.id)).length).toBe(2);
    expect((await entriesOf(server, ticket.id)).map((entry) => [entry.minutes, entry.billable])).toEqual([
      [45, false],
      [30, true],
    ]);
  });
});
