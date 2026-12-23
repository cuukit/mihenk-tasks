import { describe, expect, it } from 'vitest';
import { MESSAGES, validateCommentInput, validateTicketInput, validateTicketPatch, validateTimeEntryInput, validateUserPatch } from './validation.ts';

const valid = {
  title: 'Monitor flickers',
  description: 'Every few seconds.',
  requester: 'sam@acme.example',
  priority: 'normal',
};

describe('validateTicketInput', () => {
  it('accepts a complete ticket and fills defaults', () => {
    const result = validateTicketInput({ ...valid, title: '  Monitor flickers  ' });
    expect(result).toMatchObject({
      ok: true,
      value: { ...valid, title: 'Monitor flickers', labels: [] },
    });
  });

  it('reports every missing field', () => {
    const result = validateTicketInput({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(['description', 'priority', 'requester', 'title']);
    }
  });

  it('limits the number of labels', () => {
    const result = validateTicketInput({ ...valid, labels: ['a', 'b', 'c', 'd', 'e', 'f'] });
    expect(result).toEqual({ ok: false, errors: { labels: MESSAGES.labelsCount } });
  });

  it('rejects something that is not an object', () => {
    expect(validateTicketInput([])).toEqual({ ok: false, errors: { body: MESSAGES.body } });
  });
});

describe('validateTicketPatch', () => {
  it('checks only the fields that are present', () => {
    expect(validateTicketPatch({ status: 'resolved' })).toEqual({ ok: true, value: { status: 'resolved' } });
  });

  it('rejects an unknown status', () => {
    expect(validateTicketPatch({ status: 'done' })).toEqual({ ok: false, errors: { status: MESSAGES.status } });
  });
});

describe('validateCommentInput', () => {
  it('trims the body', () => {
    expect(validateCommentInput({ body: ' hi ' })).toEqual({ ok: true, value: { body: 'hi' } });
  });

  it('rejects an empty body', () => {
    expect(validateCommentInput({ body: '  ' })).toEqual({ ok: false, errors: { body: MESSAGES.commentRequired } });
  });
});

describe('validateTimeEntryInput', () => {
  it('turns the duration into minutes', () => {
    expect(validateTimeEntryInput({ duration: '1h 15m', date: '2026-03-09', note: ' cable ' })).toEqual({
      ok: true,
      value: { duration: '1h 15m', minutes: 75, date: '2026-03-09', note: 'cable' },
    });
  });

  it('refuses durations it cannot read or that are out of range', () => {
    expect(validateTimeEntryInput({ duration: 'a while' })).toEqual({ ok: false, errors: { duration: MESSAGES.duration } });
    expect(validateTimeEntryInput({ duration: '13h' })).toEqual({ ok: false, errors: { duration: MESSAGES.durationRange } });
    expect(validateTimeEntryInput({ duration: '0m' })).toEqual({ ok: false, errors: { duration: MESSAGES.durationRange } });
  });

  it('refuses dates that do not exist', () => {
    expect(validateTimeEntryInput({ duration: '5m', date: '2026-02-30' })).toEqual({ ok: false, errors: { date: MESSAGES.date } });
  });
});

describe('validateUserPatch', () => {
  it('takes a boolean only', () => {
    expect(validateUserPatch({ active: false })).toEqual({ ok: true, value: { active: false } });
    expect(validateUserPatch({ active: 'no' })).toEqual({ ok: false, errors: { active: MESSAGES.active } });
  });
});
