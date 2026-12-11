// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../tests/support/harness.tsx';

let server: TestServer;

beforeEach(async () => {
  server = await startServer({ seed: false });
});

afterEach(async () => {
  await server.close();
});

async function table() {
  return screen.findByRole('table', { name: 'Tickets' });
}

async function rowOf(title: string) {
  return within(await table()).getByRole('row', { name: new RegExp(title) });
}

describe('several assignees in the app', () => {
  it('shows the assignees of each ticket in the list', async () => {
    await createTicket(server, { title: 'Shared ticket', assigneeIds: ['u2', 'u3'] });
    await createTicket(server, { title: 'Lonely ticket' });
    renderApp(server);

    expect(within(await table()).getByRole('columnheader', { name: 'Assignees' })).toBeInTheDocument();
    await expect.poll(async () => (await rowOf('Shared ticket')).textContent).toContain('Grace Hopper, Alan Turing');
    expect(await rowOf('Lonely ticket')).toHaveTextContent('Unassigned');
  });

  it('filters the list by one of the assignees', async () => {
    await createTicket(server, { title: 'Shared ticket', assigneeIds: ['u2', 'u3'] });
    await createTicket(server, { title: 'Ada ticket', assigneeIds: ['u1'] });
    const { user } = renderApp(server);
    await table();
    await screen.findByRole('option', { name: 'Alan Turing' });

    await user.selectOptions(screen.getByLabelText('Assignee'), 'Alan Turing');
    await expect.poll(() => screen.queryByRole('link', { name: 'Ada ticket' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Shared ticket' })).toBeInTheDocument();
  });

  it('creates a ticket with two assignees from the form', async () => {
    const { user } = renderApp(server, { path: '/tickets/new' });
    await user.type(await screen.findByLabelText('Title'), 'Projector fan is loud');
    await user.type(screen.getByLabelText('Description'), 'Very loud during calls.');
    await user.type(screen.getByLabelText('Requester email'), 'emre@acme.example');
    const group = screen.getByRole('group', { name: 'Assignees' });
    await user.click(await within(group).findByRole('checkbox', { name: 'Alan Turing' }));
    await user.click(within(group).getByRole('checkbox', { name: 'Grace Hopper' }));
    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Projector fan is loud' })).toBeInTheDocument();
    expect(screen.getByText('Alan Turing, Grace Hopper')).toBeInTheDocument();
    const stored = await apiRequest(server, 'GET', '/api/tickets/1');
    expect([...stored.body.assigneeIds].sort()).toEqual(['u2', 'u3']);
  });

  it('edits the assignees of a ticket', async () => {
    const ticket = await createTicket(server, { title: 'Desk lamp flickers', assigneeIds: ['u3', 'u2'] });
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}` });
    expect(await screen.findByText('Alan Turing, Grace Hopper')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Edit' }));
    const group = await screen.findByRole('group', { name: 'Assignees' });
    expect(await within(group).findByRole('checkbox', { name: 'Alan Turing' })).toBeChecked();
    expect(within(group).getByRole('checkbox', { name: 'Grace Hopper' })).toBeChecked();
    expect(within(group).getByRole('checkbox', { name: 'Ada Lovelace' })).not.toBeChecked();
    await user.click(within(group).getByRole('checkbox', { name: 'Alan Turing' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Desk lamp flickers' })).toBeInTheDocument();
    expect(await screen.findByText('Grace Hopper')).toBeInTheDocument();
    expect(screen.queryByText(/Alan Turing/)).not.toBeInTheDocument();
    const stored = await apiRequest(server, 'GET', `/api/tickets/${ticket.id}`);
    expect(stored.body.assigneeIds).toEqual(['u2']);

    await user.click(screen.getByRole('link', { name: 'Edit' }));
    const again = await screen.findByRole('group', { name: 'Assignees' });
    await user.click(await within(again).findByRole('checkbox', { name: 'Grace Hopper' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('heading', { level: 1, name: 'Desk lamp flickers' });
    expect(await screen.findByText('Unassigned')).toBeInTheDocument();
  });

  it('refuses a fourth assignee in the form and saves nothing', async () => {
    const ticket = await createTicket(server, { title: 'Crowded ticket', assigneeIds: ['u1'] });
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}/edit` });
    const group = await screen.findByRole('group', { name: 'Assignees' });
    for (const name of ['Alan Turing', 'Grace Hopper', 'Katherine Johnson']) {
      await user.click(await within(group).findByRole('checkbox', { name }));
    }
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('A ticket can have at most 3 assignees.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Edit ticket' })).toBeInTheDocument();
    const stored = await apiRequest(server, 'GET', `/api/tickets/${ticket.id}`);
    expect(stored.body.assigneeIds).toEqual(['u1']);
  });

  it('says in the history who the ticket was given to', async () => {
    const ticket = await createTicket(server, { title: 'Router reboots' });
    await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}`, { assigneeIds: ['u2', 'u3'] });
    renderApp(server, { path: `/tickets/${ticket.id}` });
    const history = await screen.findByRole('list', { name: 'History' });
    await expect.poll(() => history.textContent).toContain('assigned the ticket to Grace Hopper, Alan Turing');
  });
});
