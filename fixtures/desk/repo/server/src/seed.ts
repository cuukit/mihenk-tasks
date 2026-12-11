import { computeSlaDueAt } from '../../shared/sla.ts';
import { isDone } from '../../shared/status.ts';
import type { Priority, Status, User } from '../../shared/types.ts';
import type { Clock } from './clock.ts';
import type { MemoryDb } from './repositories/memory/db.ts';
import { addUser } from './repositories/memory/userRepository.ts';
import type { Repositories } from './repositories/types.ts';

export const USERS: User[] = [
  { id: 'u1', name: 'Ada Lovelace', email: 'ada@desk.example', active: true },
  { id: 'u2', name: 'Grace Hopper', email: 'grace@desk.example', active: true },
  { id: 'u3', name: 'Alan Turing', email: 'alan@desk.example', active: true },
  { id: 'u4', name: 'Katherine Johnson', email: 'katherine@desk.example', active: true },
];

/** Left last year; still named on the tickets she closed. Demo data only. */
const FORMER: User = { id: 'u5', name: 'Margaret Hamilton', email: 'margaret@desk.example', active: false };

export function seedUsers(db: MemoryDb): void {
  for (const user of USERS) addUser(db, user);
}

interface DemoTicket {
  title: string;
  priority: Priority;
  status: Status;
  assigneeId: string | null;
  labels: string[];
  /** Hours before "now" the ticket was opened. */
  ageHours: number;
  requester: string;
}

const DEMO_TICKETS: DemoTicket[] = [
  { title: 'Printer on the 3rd floor prints blank pages', priority: 'normal', status: 'open', assigneeId: 'u2', labels: ['hardware'], ageHours: 2, requester: 'lena@acme.example' },
  { title: 'Cannot log in to the VPN from home', priority: 'urgent', status: 'in_progress', assigneeId: 'u1', labels: ['network', 'vpn'], ageHours: 3, requester: 'omar@acme.example' },
  { title: 'Request: second monitor for design team', priority: 'low', status: 'open', assigneeId: null, labels: ['hardware', 'request'], ageHours: 5, requester: 'mia@acme.example' },
  { title: 'Invoices export shows the wrong currency', priority: 'high', status: 'open', assigneeId: 'u3', labels: ['billing'], ageHours: 6, requester: 'jonas@acme.example' },
  { title: 'Shared drive is read-only for the sales folder', priority: 'normal', status: 'in_progress', assigneeId: 'u4', labels: ['storage'], ageHours: 9, requester: 'sara@acme.example' },
  { title: 'Laptop battery drains overnight', priority: 'low', status: 'open', assigneeId: null, labels: ['hardware'], ageHours: 12, requester: 'leo@acme.example' },
  { title: 'Password reset email never arrives', priority: 'high', status: 'open', assigneeId: 'u1', labels: ['accounts', 'email'], ageHours: 14, requester: 'nina@acme.example' },
  { title: 'Calendar invites arrive an hour late', priority: 'normal', status: 'resolved', assigneeId: 'u2', labels: ['email'], ageHours: 20, requester: 'paul@acme.example' },
  { title: 'New starter needs accounts on Monday', priority: 'normal', status: 'open', assigneeId: null, labels: ['accounts', 'onboarding'], ageHours: 22, requester: 'hr@acme.example' },
  { title: 'Wi-Fi drops in meeting room B', priority: 'high', status: 'in_progress', assigneeId: 'u3', labels: ['network'], ageHours: 26, requester: 'eva@acme.example' },
  { title: 'Expense app rejects receipts over 5 MB', priority: 'low', status: 'open', assigneeId: 'u4', labels: ['billing'], ageHours: 30, requester: 'tom@acme.example' },
  { title: 'Phishing email reported by finance', priority: 'urgent', status: 'resolved', assigneeId: 'u1', labels: ['security', 'email'], ageHours: 34, requester: 'finance@acme.example' },
  { title: 'Projector in the lobby shows no signal', priority: 'normal', status: 'closed', assigneeId: 'u2', labels: ['hardware'], ageHours: 40, requester: 'reception@acme.example' },
  { title: 'Add the legal team to the contracts mailbox', priority: 'low', status: 'closed', assigneeId: 'u3', labels: ['email', 'request'], ageHours: 48, requester: 'legal@acme.example' },
  { title: 'CRM is very slow in the afternoon', priority: 'high', status: 'open', assigneeId: null, labels: ['performance'], ageHours: 52, requester: 'sales@acme.example' },
  { title: 'Two-factor codes rejected on new phone', priority: 'urgent', status: 'open', assigneeId: 'u4', labels: ['accounts', 'security'], ageHours: 60, requester: 'ivan@acme.example' },
  { title: 'Desk phone has no dial tone', priority: 'normal', status: 'open', assigneeId: 'u1', labels: ['hardware', 'phones'], ageHours: 70, requester: 'kim@acme.example' },
  { title: 'Request access to the analytics dashboard', priority: 'low', status: 'resolved', assigneeId: 'u2', labels: ['accounts', 'request'], ageHours: 80, requester: 'ana@acme.example' },
  { title: 'Backups failed for the HR file share', priority: 'high', status: 'resolved', assigneeId: 'u3', labels: ['storage', 'backups'], ageHours: 96, requester: 'it-alerts@acme.example' },
  { title: 'Spam filter blocks a supplier domain', priority: 'normal', status: 'closed', assigneeId: 'u4', labels: ['email', 'security'], ageHours: 110, requester: 'buying@acme.example' },
  { title: 'Install the PDF editor on two laptops', priority: 'low', status: 'open', assigneeId: null, labels: ['software', 'request'], ageHours: 130, requester: 'max@acme.example' },
  { title: 'Website contact form sends no emails', priority: 'urgent', status: 'closed', assigneeId: 'u1', labels: ['email', 'website'], ageHours: 150, requester: 'marketing@acme.example' },
  { title: 'Keyboard missing keys after spill', priority: 'low', status: 'closed', assigneeId: 'u5', labels: ['hardware'], ageHours: 170, requester: 'ben@acme.example' },
  { title: 'Move the office printer to the new subnet', priority: 'normal', status: 'resolved', assigneeId: 'u3', labels: ['network', 'hardware'], ageHours: 200, requester: 'facilities@acme.example' },
];

const DEMO_COMMENTS: Array<{ ticket: number; authorId: string; body: string; afterHours: number }> = [
  { ticket: 1, authorId: 'u2', body: 'Swapped the toner, still blank. Ordering a new drum.', afterHours: 1 },
  { ticket: 2, authorId: 'u1', body: 'Certificate expired on the gateway. Renewing now.', afterHours: 1 },
  { ticket: 2, authorId: 'u3', body: 'Seeing the same from two other people.', afterHours: 2 },
  { ticket: 4, authorId: 'u3', body: 'Looks like the export ignores the account currency.', afterHours: 3 },
  { ticket: 8, authorId: 'u2', body: 'Time zone on the mail server was wrong after the update. Fixed.', afterHours: 5 },
  { ticket: 10, authorId: 'u3', body: 'Access point firmware update scheduled for tonight.', afterHours: 4 },
  { ticket: 12, authorId: 'u1', body: 'Blocked the sender and removed the message from all inboxes.', afterHours: 1 },
  { ticket: 16, authorId: 'u4', body: 'Asked the user to re-enrol the authenticator app.', afterHours: 2 },
  { ticket: 19, authorId: 'u3', body: 'Disk was full on the backup target. Cleaned up and re-ran.', afterHours: 6 },
];

const DEMO_TIME: Array<{ ticket: number; userId: string; minutes: number; note: string; afterHours: number }> = [
  { ticket: 1, userId: 'u2', minutes: 20, note: 'Toner swap', afterHours: 1 },
  { ticket: 2, userId: 'u1', minutes: 45, note: 'Gateway certificate', afterHours: 1 },
  { ticket: 2, userId: 'u3', minutes: 10, note: 'Collected reports', afterHours: 2 },
  { ticket: 4, userId: 'u3', minutes: 35, note: 'Traced the export', afterHours: 3 },
  { ticket: 8, userId: 'u2', minutes: 25, note: 'Mail server time zone', afterHours: 5 },
  { ticket: 12, userId: 'u1', minutes: 50, note: 'Cleaned inboxes', afterHours: 1 },
  { ticket: 19, userId: 'u3', minutes: 70, note: 'Backup target cleanup', afterHours: 6 },
];

const HOUR = 60 * 60 * 1000;

/** Demo tickets dated relative to the clock, so a fresh start always has some on track and some breached. */
export function seedDemoData(repos: Repositories & { db: MemoryDb }, clock: Clock): void {
  const now = clock.now().getTime();
  const at = (ms: number) => new Date(ms).toISOString();
  addUser(repos.db, FORMER);

  for (const demo of DEMO_TICKETS) {
    const created = now - demo.ageHours * HOUR;
    const createdAt = at(created);
    const slaDueAt = computeSlaDueAt(createdAt, demo.priority);
    const resolvedAt = isDone(demo.status) ? at(Math.min(created + 3 * HOUR, now)) : null;
    const ticket = repos.tickets.insert({
      title: demo.title,
      description: `${demo.title}.\n\nReported by ${demo.requester}.`,
      requester: demo.requester,
      status: demo.status,
      priority: demo.priority,
      assigneeId: demo.assigneeId,
      labels: demo.labels,
      createdAt,
      updatedAt: resolvedAt ?? createdAt,
      slaDueAt,
      resolvedAt,
    });
    repos.activity.insert({ ticketId: ticket.id, actorId: null, kind: 'created', from: null, to: null, at: createdAt });
  }

  for (const comment of DEMO_COMMENTS) {
    const ticket = repos.tickets.findById(comment.ticket);
    if (!ticket) continue;
    repos.comments.insert({
      ticketId: ticket.id,
      authorId: comment.authorId,
      body: comment.body,
      createdAt: at(Math.min(Date.parse(ticket.createdAt) + comment.afterHours * HOUR, now)),
    });
  }

  for (const entry of DEMO_TIME) {
    const ticket = repos.tickets.findById(entry.ticket);
    if (!ticket) continue;
    const createdAt = at(Math.min(Date.parse(ticket.createdAt) + entry.afterHours * HOUR, now));
    repos.time.insert({
      ticketId: ticket.id,
      userId: entry.userId,
      minutes: entry.minutes,
      date: createdAt.slice(0, 10),
      note: entry.note,
      createdAt,
    });
  }
}
