import { ForbiddenError, UnauthorizedError } from '../errors.js';

export function authenticate(req, apiKeys) {
  const key = req.headers['x-api-key'];
  if (typeof key !== 'string' || key === '') throw new UnauthorizedError();
  const client = apiKeys[key];
  if (!client) throw new UnauthorizedError('Unknown API key');
  return client;
}

// `roles` is the list of roles a route accepts; admin may do everything.
export function authorize(client, roles) {
  if (client.role === 'admin') return;
  if (!roles || !roles.includes(client.role)) throw new ForbiddenError();
}
