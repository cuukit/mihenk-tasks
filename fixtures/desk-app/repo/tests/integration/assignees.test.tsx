import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../support/harness.tsx';

describe('assigning tickets', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  async function rowOf(title: string) {
    const table = await screen.findByRole('table', { name: 'Tickets' });
    return within(table).getByRole('row', { name: new RegExp(title) });
  }

  it('assigns a new ticket from the form and shows who has it', async () => {
    const { user } = renderApp(server, { path: '/tickets/new' });
    await user.type(await screen.findByLabelText('Title'), 'Badge reader dead');
    await user.type(screen.getByLabelText('Description'), 'Front door.');
    await user.type(screen.getByLabelText('Requester email'), 'olga@acme.example');
    await screen.findByRole('option', { name: 'Grace Hopper' });
    await user.selectOptions(screen.getByLabelText('Assignee'), 'Grace Hopper');
    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    await screen.findByRole('heading', { level: 1, name: 'Badge reader dead' });
    expect(await screen.findByText('Grace Hopper', { selector: 'dd' })).toBeInTheDocument();
    expect((await apiRequest(server, 'GET', '/api/tickets/1')).body.assigneeId).toBe('u2');

    await user.click(screen.getByRole('link', { name: 'Back to tickets' }));
    expect(within(await rowOf('Badge reader dead')).getByText('Grace Hopper')).toBeInTheDocument();
  });

  it('reassigns a ticket from the edit form', async () => {
    const ticket = await createTicket(server, { title: 'Docking station', assigneeId: 'u1' });
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}/edit` });
    await screen.findByRole('option', { name: 'Alan Turing' });
    expect(screen.getByLabelText('Assignee')).toHaveDisplayValue('Ada Lovelace');
    await user.selectOptions(screen.getByLabelText('Assignee'), 'Alan Turing');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await screen.findByRole('heading', { level: 1, name: 'Docking station' });
    expect(await screen.findByText('Alan Turing', { selector: 'dd' })).toBeInTheDocument();
  });

  it('lists the tickets of one person, or nobody, with the Assignee filter', async () => {
    await createTicket(server, { title: 'Grace one', assigneeId: 'u2' });
    await createTicket(server, { title: 'Alan one', assigneeId: 'u3' });
    await createTicket(server, { title: 'Nobody yet' });
    const { user } = renderApp(server);
    await screen.findByRole('table', { name: 'Tickets' });
    await screen.findByRole('option', { name: 'Alan Turing' });

    await user.selectOptions(screen.getByLabelText('Assignee'), 'Alan Turing');
    expect(await screen.findByText('Page 1 of 1 · 1 ticket')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Alan one' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Assignee'), 'Unassigned');
    expect(await screen.findByRole('link', { name: 'Nobody yet' })).toBeInTheDocument();
    expect(within(await rowOf('Nobody yet')).getByText('Unassigned')).toBeInTheDocument();
  });

  it('offers only active people, but still names those who left', async () => {
    await createTicket(server, { title: 'Katherine had it', assigneeId: 'u4' });
    await apiRequest(server, 'PATCH', '/api/users/u4', { active: false });
    const { user } = renderApp(server, { path: '/tickets/new' });
    await screen.findByRole('option', { name: 'Grace Hopper' });
    expect(within(screen.getByLabelText('Assignee')).queryByRole('option', { name: 'Katherine Johnson' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Tickets' }));
    expect(await within(await rowOf('Katherine had it')).findByText('Katherine Johnson')).toBeInTheDocument();
    expect(within(screen.getByLabelText('Assignee')).getByRole('option', { name: 'Katherine Johnson (left)' })).toBeInTheDocument();
  });
});
