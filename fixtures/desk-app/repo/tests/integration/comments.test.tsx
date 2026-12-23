import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, type TestServer } from '../support/harness.tsx';

describe('commenting on a ticket', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('posts a comment as the signed-in user and keeps it', async () => {
    const ticket = await createTicket(server, { title: 'Headset crackles' });
    const { user, unmount } = renderApp(server, { path: `/tickets/${ticket.id}`, userId: 'u2' });

    expect(await screen.findByText('No comments yet.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Comment'), 'Replaced the cable, please try again.');
    await user.click(screen.getByRole('button', { name: 'Post comment' }));

    const list = await screen.findByRole('list', { name: 'Comments' });
    const comment = within(list).getByRole('article', { name: 'Comment by Grace Hopper' });
    expect(comment).toHaveTextContent('Replaced the cable, please try again.');
    expect(screen.getByLabelText('Comment')).toHaveValue('');

    const stored = await apiRequest(server, 'GET', `/api/tickets/${ticket.id}/comments`);
    expect(stored.body).toEqual([expect.objectContaining({ authorId: 'u2', body: 'Replaced the cable, please try again.' })]);

    unmount();
    renderApp(server, { path: `/tickets/${ticket.id}` });
    expect(await screen.findByText('Replaced the cable, please try again.')).toBeInTheDocument();
  });

  it('does not post an empty comment', async () => {
    const ticket = await createTicket(server);
    const { user } = renderApp(server, { path: `/tickets/${ticket.id}` });
    await user.click(await screen.findByRole('button', { name: 'Post comment' }));
    expect(screen.getByLabelText('Comment')).toHaveAccessibleDescription('Comment cannot be empty.');
    const stored = await apiRequest(server, 'GET', `/api/tickets/${ticket.id}/comments`);
    expect(stored.body).toEqual([]);
  });
});
