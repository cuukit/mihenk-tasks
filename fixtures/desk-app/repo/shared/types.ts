// The contract between server/ and web/. Both sides import these types; change them here first.

export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type Status = (typeof STATUSES)[number];

export const PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  /** People who left keep their name on old tickets but cannot be given new ones. */
  active: boolean;
}

export interface UserPatch {
  active?: boolean;
}

export interface Ticket {
  id: number;
  title: string;
  description: string;
  /** Email address of the person who reported the problem. */
  requester: string;
  status: Status;
  priority: Priority;
  assigneeId: string | null;
  labels: string[];
  createdAt: string;
  updatedAt: string;
  /** Resolution target, see shared/sla.ts. Set once at creation. */
  slaDueAt: string;
  /** When the ticket was last resolved or closed; null while it is open. */
  resolvedAt: string | null;
}

/** What list endpoints return for a ticket: everything but the description. */
export type TicketSummary = Omit<Ticket, 'description'>;

export interface Comment {
  id: number;
  ticketId: number;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface TicketInput {
  title: string;
  description: string;
  requester: string;
  priority: Priority;
  assigneeId?: string | null;
  labels?: string[];
}

export interface TicketPatch {
  title?: string;
  description?: string;
  requester?: string;
  priority?: Priority;
  assigneeId?: string | null;
  labels?: string[];
  status?: Status;
}

export interface CommentInput {
  body: string;
}

export const ACTIVITY_KINDS = ['created', 'status', 'priority', 'assignee', 'title', 'labels', 'comment', 'time'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/** One line of a ticket's history. `from` and `to` hold the raw values (a status, a user id, minutes). */
export interface ActivityEvent {
  id: number;
  ticketId: number;
  /** Who did it; null when it came from outside the desk (the requester portal). */
  actorId: string | null;
  kind: ActivityKind;
  from: string | null;
  to: string | null;
  at: string;
}

export interface TimeEntry {
  id: number;
  ticketId: number;
  userId: string;
  minutes: number;
  /** The day the work was done, YYYY-MM-DD. */
  date: string;
  note: string;
  createdAt: string;
}

export interface TimeEntryInput {
  /** As typed: "1h 30m", "45m", "2h". */
  duration: string;
  date?: string;
  note?: string;
}

export interface TicketTime {
  entries: TimeEntry[];
  totalMinutes: number;
}

/** The dashboard's counts over tickets that are not resolved or closed. */
export interface Summary {
  open: number;
  inProgress: number;
  unassigned: number;
  dueSoon: number;
  breached: number;
}

/** An email waiting for the mailer. In development nothing is sent; the outbox shows what would be. */
export interface OutboxEmail {
  id: number;
  ticketId: number;
  to: string;
  subject: string;
  body: string;
  queuedAt: string;
}

/** A ticket as its requester sees it on the portal. */
export interface PortalTicket {
  id: number;
  title: string;
  status: Status;
  createdAt: string;
  replyCount: number;
  replies: PortalReply[];
  canReopen: boolean;
  /** What the requester's department is charged for this ticket so far. */
  billableMinutes: number;
}

export interface PortalReply {
  author: string;
  body: string;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export type ErrorCode =
  | 'bad_request'
  | 'validation_failed'
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'invalid_transition'
  | 'internal_error';

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    /** Present for validation_failed: one message per request field. */
    fields?: Record<string, string>;
  };
}
