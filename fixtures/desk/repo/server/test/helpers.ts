import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app.ts';
import { manualClock, type ManualClock } from '../src/clock.ts';
import { silentLogger } from '../src/logger.ts';

export const NOW = '2026-03-10T12:00:00.000Z';

export interface TestApi {
  clock: ManualClock;
  request(method: string, path: string, body?: unknown, headers?: Record<string, string>): Promise<{ status: number; body: any }>;
  /** The response as fetch gives it, for endpoints that do not answer JSON. */
  raw(method: string, path: string, headers?: Record<string, string>): Promise<Response>;
  close(): Promise<void>;
}

export async function startApi(options: { seed?: boolean } = {}): Promise<TestApi> {
  const clock = manualClock(NOW);
  const server: Server = createServer(createApp({ clock, seed: options.seed ?? false, logger: silentLogger }));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;

  return {
    clock,
    async request(method, path, body, headers = {}) {
      const response = await fetch(base + path, {
        method,
        headers: { 'Content-Type': 'application/json', 'X-User-Id': 'u1', ...headers },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      });
      const text = await response.text();
      return { status: response.status, body: text === '' ? undefined : JSON.parse(text) };
    },
    raw(method, path, headers = {}) {
      return fetch(base + path, { method, headers: { 'X-User-Id': 'u1', ...headers } });
    },
    close: () => new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

export const validTicket = {
  title: 'Monitor flickers',
  description: 'The left monitor flickers every few seconds.',
  requester: 'sam@acme.example',
  priority: 'normal',
};
