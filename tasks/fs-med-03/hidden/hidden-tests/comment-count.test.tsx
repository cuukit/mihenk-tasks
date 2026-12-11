// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../tests/support/harness.tsx';

let server: TestServer;

async function comment(ticketId: number, body: string) {
  const res = await apiRequest(server, 'POST', `/api/tickets/${ticketId}/comments`, { body });
  expect(res.status).toBe(201);
}

async function row(title: string) {
  const table = await screen.findByRole('table', { name: 'Tickets' });
  return within(table).getByRole('row', { name: new RegExp(title) });
}

beforeEach(async () => {
  server = await startServer({ seed: false });
});

afterEach(async () => {
  await server.close();
});

describe('comment count in the ticket list API', () => {
  it('reports the number of comments on each ticket', async () => {
    const busy = await createTicket(server, { title: 'Busy ticket' });
    const quiet = await createTicket(server, { title: 'Quiet ticket' });
    const single = await createTicket(server, { title: 'Single ticket' });
    await comment(busy.id, 'First');
    await comment(busy.id, 'Second');
    await comment(single.id, 'Only one');
    await comment(busy.id, 'Third');

    const res = await apiRequest(server, 'GET', '/api/tickets');
    expect(res.status).toBe(200);
    const counts = Object.fromEntries(res.body.items.map((t: { title: string; commentCount: unknown }) => [t.title, t.commentCount]));
    expect(counts).toEqual({ 'Busy ticket': 3, 'Quiet ticket': 0, 'Single ticket': 1 });
    expect(quiet.id).toBeGreaterThan(0);
  });

  it('counts comments on every page and with filters', async () => {
    const first = await createTicket(server, { title: 'Page one ticket', priority: 'high' });
    await createTicket(server, { title: 'Page two ticket', priority: 'low' });
    await comment(first.id, 'Hello');
    await comment(first.id, 'Again');

    const paged = await apiRequest(server, 'GET', '/api/tickets?sort=oldest&pageSize=1&page=1');
    expect(paged.body.items[0]).toMatchObject({ title: 'Page one ticket', commentCount: 2 });
    const filtered = await apiRequest(server, 'GET', '/api/tickets?priority=low');
    expect(filtered.body.items[0]).toMatchObject({ title: 'Page two ticket', commentCount: 0 });
  });
});

describe('comment count in the ticket list page', () => {
  it('shows "No comments", "1 comment" and "N comments" in each row', async () => {
    const busy = await createTicket(server, { title: 'Busy ticket' });
    await createTicket(server, { title: 'Quiet ticket' });
    const single = await createTicket(server, { title: 'Single ticket' });
    await comment(busy.id, 'First');
    await comment(busy.id, 'Second');
    await comment(single.id, 'Only one');

    renderApp(server);

    expect(await row('Busy ticket')).toHaveTextContent(/(^|\D)2 comments/);
    expect(await row('Quiet ticket')).toHaveTextContent(/No comments/);
    expect(await row('Quiet ticket')).not.toHaveTextContent(/\d+ comments?/);
    const singleRow = await row('Single ticket');
    expect(singleRow).toHaveTextContent(/(^|\D)1 comment(?!s)/);
    expect(singleRow).not.toHaveTextContent(/No comments/);
  });

  it('shows the new count after a comment is posted from the ticket page', async () => {
    const ticket = await createTicket(server, { title: 'Discussed ticket' });
    await comment(ticket.id, 'Earlier');
    const { user } = renderApp(server);

    expect(await row('Discussed ticket')).toHaveTextContent(/(^|\D)1 comment(?!s)/);
    await user.click(screen.getByRole('link', { name: 'Discussed ticket' }));
    await user.type(await screen.findByLabelText('Comment'), 'A reply');
    await user.click(screen.getByRole('button', { name: 'Post comment' }));
    expect(await screen.findByText('A reply')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Back to tickets' }));

    await screen.findByRole('table', { name: 'Tickets' });
    expect(await row('Discussed ticket')).toHaveTextContent(/(^|\D)2 comments/);
  });
});
