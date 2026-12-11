// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../tests/support/harness.tsx';

const MESSAGE = 'Labels can only use lowercase letters, numbers and dashes, up to 24 characters each.';

const ticket = {
  title: 'Badge reader rejects my card',
  description: 'Since this morning.',
  requester: 'olga@acme.example',
  priority: 'normal',
};

let server: TestServer;

beforeEach(async () => {
  server = await startServer({ seed: false });
});

afterEach(async () => {
  await server.close();
});

describe('label validation in the API', () => {
  it.each([
    ['a space and capitals', 'Needs Info'],
    ['capitals', 'VPN'],
    ['an underscore', 'needs_info'],
    ['more than 24 characters', 'a'.repeat(25)],
  ])('refuses a new ticket with a label containing %s', async (_, label) => {
    const res = await apiRequest(server, 'POST', '/api/tickets', { ...ticket, labels: ['hardware', label] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_failed');
    expect(res.body.error.fields.labels).toBe(MESSAGE);

    const list = await apiRequest(server, 'GET', '/api/tickets');
    expect(list.body.total).toBe(0);
  });

  it('refuses an edit with a bad label and keeps the old labels', async () => {
    const created = await createTicket(server, { labels: ['billing'] });
    const res = await apiRequest(server, 'PATCH', `/api/tickets/${created.id}`, { labels: ['billing', 'Bad Label'] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_failed');
    expect(res.body.error.fields.labels).toBe(MESSAGE);

    const stored = await apiRequest(server, 'GET', `/api/tickets/${created.id}`);
    expect(stored.body.labels).toEqual(['billing']);
  });

  it('still accepts good labels, trimmed and without repeats', async () => {
    const res = await apiRequest(server, 'POST', '/api/tickets', {
      ...ticket,
      labels: [' needs-info ', 'vip', 'vip', 'a'.repeat(24), 'tier-2'],
    });
    expect(res.status).toBe(201);
    expect(res.body.labels).toEqual(['needs-info', 'vip', 'a'.repeat(24), 'tier-2']);
  });
});

describe('label errors in the ticket form', () => {
  it('shows the message with the Labels field when creating, and saves nothing', async () => {
    const { user } = renderApp(server, { path: '/tickets/new' });
    await user.type(await screen.findByLabelText('Title'), ticket.title);
    await user.type(screen.getByLabelText('Description'), ticket.description);
    await user.type(screen.getByLabelText('Requester email'), ticket.requester);
    await user.type(screen.getByLabelText('Labels'), 'hardware, Needs Info');
    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    await screen.findByText(MESSAGE);
    expect(screen.getByLabelText('Labels')).toHaveAccessibleDescription(expect.stringContaining(MESSAGE));
    expect(screen.getByRole('heading', { level: 1, name: 'New ticket' })).toBeInTheDocument();
    expect(screen.queryByText(/Something went wrong/)).not.toBeInTheDocument();

    const list = await apiRequest(server, 'GET', '/api/tickets');
    expect(list.body.total).toBe(0);
  });

  it('shows the message with the Labels field when editing, and keeps the ticket as it was', async () => {
    const created = await createTicket(server, { title: 'Laptop fan is loud', labels: ['hardware'] });
    const { user } = renderApp(server, { path: `/tickets/${created.id}/edit` });
    const labels = await screen.findByLabelText('Labels');
    await user.clear(labels);
    await user.type(labels, 'hardware, Bad Label');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await screen.findByText(MESSAGE);
    expect(screen.getByLabelText('Labels')).toHaveAccessibleDescription(expect.stringContaining(MESSAGE));
    expect(screen.getByRole('heading', { level: 1, name: 'Edit ticket' })).toBeInTheDocument();
    expect(screen.queryByText(/Something went wrong/)).not.toBeInTheDocument();

    const stored = await apiRequest(server, 'GET', `/api/tickets/${created.id}`);
    expect(stored.body.labels).toEqual(['hardware']);
  });

  it('saves a ticket whose labels are fine', async () => {
    const { user } = renderApp(server, { path: '/tickets/new' });
    await user.type(await screen.findByLabelText('Title'), ticket.title);
    await user.type(screen.getByLabelText('Description'), ticket.description);
    await user.type(screen.getByLabelText('Requester email'), ticket.requester);
    await user.type(screen.getByLabelText('Labels'), 'hardware, needs-info');
    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    expect(await screen.findByRole('heading', { level: 1, name: ticket.title })).toBeInTheDocument();
    const list = await apiRequest(server, 'GET', '/api/tickets');
    expect(list.body.items[0].labels).toEqual(['hardware', 'needs-info']);
  });
});
