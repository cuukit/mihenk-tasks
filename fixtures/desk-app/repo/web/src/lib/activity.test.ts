import { describe, expect, it } from 'vitest';
import type { ActivityEvent, User } from '../../../shared/types.ts';
import { actorName, describeActivity } from './activity.ts';

const users = new Map<string, User>([['u2', { id: 'u2', name: 'Grace Hopper', email: 'grace@desk.example', active: true }]]);

function event(fields: Partial<ActivityEvent>): ActivityEvent {
  return { id: 1, ticketId: 1, actorId: 'u2', kind: 'created', from: null, to: null, at: '2026-03-10T12:00:00.000Z', ...fields };
}

describe('describeActivity', () => {
  it('names statuses and priorities the way the app does', () => {
    expect(describeActivity(event({ kind: 'status', from: 'in_progress', to: 'resolved' }), users)).toBe(
      'changed the status from In progress to Resolved',
    );
    expect(describeActivity(event({ kind: 'priority', from: 'low', to: 'urgent' }), users)).toBe('changed the priority from Low to Urgent');
  });

  it('names the new assignee, or says the ticket was unassigned', () => {
    expect(describeActivity(event({ kind: 'assignee', from: null, to: 'u2' }), users)).toBe('assigned the ticket to Grace Hopper');
    expect(describeActivity(event({ kind: 'assignee', from: 'u2', to: null }), users)).toBe('unassigned the ticket');
  });

  it('shows logged time as a duration', () => {
    expect(describeActivity(event({ kind: 'time', to: '75' }), users)).toBe('logged 1h 15m');
  });

  it('credits changes without an agent to the requester', () => {
    expect(actorName(event({ actorId: null }), users)).toBe('The requester');
    expect(actorName(event({}), users)).toBe('Grace Hopper');
  });
});
