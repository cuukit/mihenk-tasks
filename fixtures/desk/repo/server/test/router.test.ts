import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Router } from '../src/http/router.ts';

describe('Router', () => {
  const noop = () => ({ body: null });

  it('matches a static route', () => {
    const router = new Router().get('/api/health', noop);
    const match = router.match('GET', '/api/health');
    assert.equal(match.kind, 'found');
  });

  it('extracts named params', () => {
    const router = new Router().get('/api/tickets/:id/comments', noop);
    const match = router.match('GET', '/api/tickets/42/comments');
    assert.equal(match.kind, 'found');
    assert.deepEqual(match.kind === 'found' && match.params, { id: '42' });
  });

  it('ignores a trailing slash', () => {
    const router = new Router().get('/api/tickets', noop);
    assert.equal(router.match('GET', '/api/tickets/').kind, 'found');
  });

  it('tells a wrong method from an unknown path', () => {
    const router = new Router().get('/api/tickets', noop);
    assert.equal(router.match('DELETE', '/api/tickets').kind, 'method_not_allowed');
    assert.equal(router.match('GET', '/api/nothing').kind, 'not_found');
  });
});
