import { describe, expect, it } from 'vitest';
import { parseTicketQuery, toSearchParams } from './query.ts';

describe('ticket query', () => {
  it('round-trips through search params', () => {
    const params = toSearchParams({ status: 'open', q: 'vpn', sort: 'sla', page: 2 });
    expect(params.toString()).toBe('status=open&q=vpn&sort=sla&page=2');
    expect(parseTicketQuery(params)).toEqual({
      ok: true,
      value: { status: 'open', q: 'vpn', sort: 'sla', page: 2, pageSize: 20 },
    });
  });

  it('leaves out empty values', () => {
    expect(toSearchParams({ status: undefined, q: '' }).toString()).toBe('');
  });

  it('rejects values it does not know', () => {
    const result = parseTicketQuery(new URLSearchParams('status=done&page=0'));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['page', 'status']);
  });
});
