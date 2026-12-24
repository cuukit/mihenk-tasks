import type { Ticket } from '../../../shared/types.ts';

const PREFIX = { reply: 'Re', resolved: 'Resolved' } as const;

/** "Re: [#12] Printer jams". Requesters' mail rules match on the bracketed number. */
export function subjectFor(kind: keyof typeof PREFIX, ticket: Pick<Ticket, 'id' | 'title'>): string {
  return `${PREFIX[kind]}: [#${ticket.id}] ${ticket.title}`;
}
