import type { SortKey } from '../../../shared/query.ts';
import type { ActivityEvent, Comment, OutboxEmail, Priority, Status, Ticket, TicketSummary, TimeEntry, User } from '../../../shared/types.ts';

export interface TicketFilter {
  status?: Status;
  priority?: Priority;
  /** A user id, or UNASSIGNED from shared/query.ts. */
  assignee?: string;
  label?: string;
  /** Case-insensitive text found in the title or the description. */
  q?: string;
}

export interface TicketRepository {
  insert(ticket: Omit<Ticket, 'id'>): Ticket;
  update(ticket: Ticket): Ticket;
  findById(id: number): Ticket | undefined;
  search(filter: TicketFilter, sort: SortKey): TicketSummary[];
  labelsInUse(): string[];
}

export interface CommentRepository {
  insert(comment: Omit<Comment, 'id'>): Comment;
  listByTicket(ticketId: number): Comment[];
  countByTicket(ticketId: number): number;
}

export interface UserRepository {
  list(): User[];
  findById(id: string): User | undefined;
  update(user: User): User;
}

export interface ActivityRepository {
  insert(event: Omit<ActivityEvent, 'id'>): ActivityEvent;
  listByTicket(ticketId: number): ActivityEvent[];
}

export interface TimeEntryRepository {
  insert(entry: Omit<TimeEntry, 'id'>): TimeEntry;
  findById(id: number): TimeEntry | undefined;
  listByTicket(ticketId: number): TimeEntry[];
  remove(id: number): void;
}

export interface OutboxRepository {
  insert(email: Omit<OutboxEmail, 'id'>): OutboxEmail;
  list(filter?: { ticketId?: number }): OutboxEmail[];
}

export interface Repositories {
  tickets: TicketRepository;
  comments: CommentRepository;
  users: UserRepository;
  activity: ActivityRepository;
  time: TimeEntryRepository;
  outbox: OutboxRepository;
}
