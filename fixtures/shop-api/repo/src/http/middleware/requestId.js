import { randomUUID } from 'node:crypto';

export function requestIdFor(req) {
  const incoming = req.headers['x-request-id'];
  if (typeof incoming === 'string' && /^[A-Za-z0-9._-]{1,64}$/.test(incoming)) {
    return incoming;
  }
  return randomUUID();
}
