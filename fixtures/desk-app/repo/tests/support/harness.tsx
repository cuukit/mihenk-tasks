// Runs the real API in-process on a free port and points the real web client at it,
// so page and flow tests exercise both sides together without a browser.
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createApp } from '../../server/src/app.ts';
import { manualClock, type ManualClock } from '../../server/src/clock.ts';
import { silentLogger } from '../../server/src/logger.ts';
import type { Ticket, TicketInput } from '../../shared/types.ts';
import { createApiClient } from '../../web/src/api/client.ts';
import { App } from '../../web/src/App.tsx';

/** The moment every test server starts at. */
export const TEST_NOW = '2026-03-10T12:00:00.000Z';

export interface TestServer {
  baseUrl: string;
  clock: ManualClock;
  close(): Promise<void>;
}

export interface StartOptions {
  /** Add the demo tickets and comments (the users are always there). Default true. */
  seed?: boolean;
  now?: string;
}

export async function startServer(options: StartOptions = {}): Promise<TestServer> {
  const clock = manualClock(options.now ?? TEST_NOW);
  const server: Server = createServer(createApp({ clock, seed: options.seed ?? true, logger: silentLogger }));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    clock,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

export interface RenderOptions {
  path?: string;
  /** The acting user; u1 is Ada Lovelace. */
  userId?: string;
}

export function renderApp(server: TestServer, options: RenderOptions = {}) {
  const user = userEvent.setup();
  const client = createApiClient({ baseUrl: server.baseUrl, userId: options.userId ?? 'u1' });
  const view = render(<App client={client} initialPath={options.path ?? '/tickets'} clock={() => server.clock.now()} />);
  return { user, client, ...view };
}

export interface ApiResponse {
  status: number;
  body: any;
}

/** A raw request, for asserting on status codes and payloads exactly as sent. */
export async function apiRequest(
  server: TestServer,
  method: string,
  path: string,
  body?: unknown,
  options: { userId?: string } = {},
): Promise<ApiResponse> {
  const response = await fetch(server.baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-User-Id': options.userId ?? 'u1' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text === '' ? undefined : JSON.parse(text) };
}

/** Creates a ticket through the API with sensible defaults; throws unless it is created. */
export async function createTicket(server: TestServer, fields: Partial<TicketInput> & Record<string, unknown> = {}): Promise<Ticket> {
  const res = await apiRequest(server, 'POST', '/api/tickets', {
    title: 'Something is broken',
    description: 'It worked yesterday.',
    requester: 'someone@acme.example',
    priority: 'normal',
    ...fields,
  });
  if (res.status !== 201) throw new Error(`Creating a ticket failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body as Ticket;
}
