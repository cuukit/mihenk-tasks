// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../tests/support/harness.tsx';

const LEFT_MESSAGE = 'This person is no longer active and cannot be given tickets.';

let server: TestServer;

beforeEach(async () => {
  server = await startServer({ seed: false });
});

afterEach(async () => {
  await server.close();
});

async function ticketOfSomeoneWhoLeft(title = 'Monitor arm is loose') {
  const ticket = await createTicket(server, { title, assigneeId: 'u4' });
  const res = await apiRequest(server, 'PATCH', '/api/users/u4', { active: false });
  expect(res.status).toBe(200);
  return ticket;
}

describe('a ticket whose assignee left', () => {
  it('accepts the whole ticket written back unchanged', async () => {
    const ticket = await ticketOfSomeoneWhoLeft();
    const current = (await apiRequest(server, 'GET', `/api/tickets/${ticket.id}`)).body;
    const res = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}`, {
      title: 'Monitor arm is loose (desk 4.12)',
      description: current.description,
      requester: current.requester,
      priority: 'high',
      assigneeId: current.assigneeId,
      labels: current.labels,
      status: 'in_progress',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: 'Monitor arm is loose (desk 4.12)', priority: 'high', status: 'in_progress', assigneeId: 'u4' });
  });

  it('still refuses to give anyone who left a ticket', async () => {
    const second = await createTicket(server, { title: 'Second', assigneeId: 'u4' });
    const theirs = await ticketOfSomeoneWhoLeft();
    const other = await createTicket(server, { title: 'Other ticket', assigneeId: 'u1' });

    const create = await apiRequest(server, 'POST', '/api/tickets', {
      title: 'New ticket for her',
      description: 'x',
      requester: 'emre@acme.example',
      priority: 'normal',
      assigneeId: 'u4',
    });
    expect(create.status).toBe(400);
    expect(create.body.error.fields.assigneeId).toBe(LEFT_MESSAGE);

    const give = await apiRequest(server, 'PATCH', `/api/tickets/${other.id}`, { assigneeId: 'u4' });
    expect(give.status).toBe(400);
    expect(give.body.error.fields.assigneeId).toBe(LEFT_MESSAGE);
    expect((await apiRequest(server, 'GET', `/api/tickets/${other.id}`)).body.assigneeId).toBe('u1');

    const away = await apiRequest(server, 'PATCH', `/api/tickets/${theirs.id}`, { assigneeId: 'u2' });
    expect(away.status).toBe(200);
    const back = await apiRequest(server, 'PATCH', `/api/tickets/${theirs.id}`, { assigneeId: 'u4' });
    expect(back.status).toBe(400);
    expect(back.body.error.fields.assigneeId).toBe(LEFT_MESSAGE);

    const cleared = await apiRequest(server, 'PATCH', `/api/tickets/${second.id}`, { assigneeId: null });
    expect(cleared.status).toBe(200);
    expect(cleared.body.assigneeId).toBeNull();
  });

  it('keeps the assignee when the ticket is edited in the app', async () => {
    const ticket = await ticketOfSomeoneWhoLeft();
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}/edit` });
    const select = await screen.findByLabelText('Assignee');
    await within(select).findByRole('option', { name: 'Katherine Johnson (left)' });
    expect(select).toHaveDisplayValue('Katherine Johnson (left)');

    const title = screen.getByLabelText('Title');
    await user.clear(title);
    await user.type(title, 'Monitor arm is loose again');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Monitor arm is loose again' })).toBeInTheDocument();
    const stored = await apiRequest(server, 'GET', `/api/tickets/${ticket.id}`);
    expect(stored.body.assigneeId).toBe('u4');
    expect(stored.body.title).toBe('Monitor arm is loose again');
  });

  it('keeps the assignee when the form is changed back before saving', async () => {
    const ticket = await ticketOfSomeoneWhoLeft();
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}/edit` });
    const select = await screen.findByLabelText('Assignee');
    await within(select).findByRole('option', { name: 'Ada Lovelace' });
    await user.selectOptions(select, 'Ada Lovelace');
    await user.selectOptions(select, 'Katherine Johnson (left)');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('heading', { level: 1, name: 'Monitor arm is loose' });
    expect((await apiRequest(server, 'GET', `/api/tickets/${ticket.id}`)).body.assigneeId).toBe('u4');
  });

  it('can be moved to someone else, and then not back', async () => {
    const ticket = await ticketOfSomeoneWhoLeft();
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}/edit` });
    const select = await screen.findByLabelText('Assignee');
    await within(select).findByRole('option', { name: 'Ada Lovelace' });
    await user.selectOptions(select, 'Ada Lovelace');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('heading', { level: 1, name: 'Monitor arm is loose' });
    expect((await apiRequest(server, 'GET', `/api/tickets/${ticket.id}`)).body.assigneeId).toBe('u1');

    await user.click(screen.getByRole('link', { name: 'Edit' }));
    const again = await screen.findByLabelText('Assignee');
    await within(again).findByRole('option', { name: 'Grace Hopper' });
    expect(within(again).queryByRole('option', { name: /Katherine Johnson/ })).not.toBeInTheDocument();
  });

  it('is not offered for other tickets', async () => {
    await ticketOfSomeoneWhoLeft();
    const other = await createTicket(server, { title: 'Other ticket', assigneeId: 'u1' });
    const { user } = renderApp(server, { path: `/tickets/${other.id}/edit` });
    const select = await screen.findByLabelText('Assignee');
    await within(select).findByRole('option', { name: 'Grace Hopper' });
    expect(within(select).queryByRole('option', { name: /Katherine Johnson/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'New ticket' }));
    const fresh = await screen.findByLabelText('Assignee');
    await within(fresh).findByRole('option', { name: 'Grace Hopper' });
    expect(within(fresh).queryByRole('option', { name: /Katherine Johnson/ })).not.toBeInTheDocument();
  });
});
