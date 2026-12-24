import type { Priority, Ticket, TicketInput } from '../../../shared/types.ts';

/** What the ticket form edits: plain strings where the inputs are text. */
export interface TicketFormValues {
  title: string;
  description: string;
  requester: string;
  priority: Priority;
  assigneeId: string | null;
  /** Comma-separated, as typed. */
  labels: string;
}

export function emptyFormValues(): TicketFormValues {
  return { title: '', description: '', requester: '', priority: 'normal', assigneeId: null, labels: '' };
}

export function formValuesFromTicket(ticket: Ticket): TicketFormValues {
  return {
    title: ticket.title,
    description: ticket.description,
    requester: ticket.requester,
    priority: ticket.priority,
    assigneeId: ticket.assigneeId,
    labels: ticket.labels.join(', '),
  };
}

export function parseLabels(text: string): string[] {
  return text
    .split(',')
    .map((label) => label.trim())
    .filter((label) => label !== '');
}

export function toTicketInput(values: TicketFormValues): TicketInput {
  return {
    title: values.title,
    description: values.description,
    requester: values.requester,
    priority: values.priority,
    assigneeId: values.assigneeId,
    labels: parseLabels(values.labels),
  };
}
