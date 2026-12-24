import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from './client.ts';

function respond(status: number, body: unknown) {
  return vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }));
}

describe('api client', () => {
  it('sends the query and the acting user', async () => {
    const fetch = respond(200, { items: [], page: 1, pageSize: 20, total: 0 });
    const client = createApiClient({ baseUrl: 'http://api.test/', userId: 'u2', fetch });
    await client.listTickets({ status: 'open', page: 2 });
    expect(fetch).toHaveBeenCalledWith('http://api.test/api/tickets?status=open&page=2', expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({ 'X-User-Id': 'u2' }),
    }));
  });

  it('turns error bodies into ApiError with field messages', async () => {
    const fetch = respond(400, { error: { code: 'validation_failed', message: 'Nope', fields: { title: 'Title is required.' } } });
    const client = createApiClient({ fetch });
    const error = await client.createTicket({ title: '', description: '', requester: '', priority: 'low' }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'validation_failed', fields: { title: 'Title is required.' } });
  });

  it('builds the export link from the filters, without paging', () => {
    const client = createApiClient({ baseUrl: 'http://api.test' });
    expect(client.exportUrl({ status: 'open', sort: 'sla', page: 3, pageSize: 50 })).toBe(
      'http://api.test/api/tickets/export.csv?status=open&sort=sla',
    );
    expect(client.exportUrl({})).toBe('http://api.test/api/tickets/export.csv');
  });

  it('sends the requester address for the portal view', async () => {
    const fetch = respond(200, { id: 1 });
    const client = createApiClient({ fetch, userId: 'u1' });
    await client.getPortalTicket(1, 'mo@acme.example');
    expect(fetch).toHaveBeenCalledWith('/api/portal/tickets/1', expect.objectContaining({
      headers: expect.objectContaining({ 'X-Requester-Email': 'mo@acme.example' }),
    }));
  });

  it('reports a server that cannot be reached', async () => {
    const client = createApiClient({ fetch: vi.fn(async () => Promise.reject(new TypeError('fetch failed'))) });
    await expect(client.listUsers()).rejects.toMatchObject({ code: 'network_error' });
  });
});
