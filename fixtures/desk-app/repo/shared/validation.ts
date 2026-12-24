// Validation rules shared by the API and the forms. Messages are shown to people as they are.
import { PRIORITIES, STATUSES } from './types.ts';
import { parseDuration } from './duration.ts';
import type { CommentInput, Priority, Status, TicketInput, TicketPatch, TimeEntryInput, UserPatch } from './types.ts';

export type FieldErrors = Record<string, string>;

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

export const LIMITS = {
  titleMin: 3,
  titleMax: 120,
  descriptionMax: 5000,
  labelsMax: 5,
  commentMax: 2000,
  entryMinutesMax: 12 * 60,
  noteMax: 200,
} as const;

export const MESSAGES = {
  body: 'Request body must be a JSON object.',
  titleRequired: 'Title is required.',
  titleLength: `Title must be between ${LIMITS.titleMin} and ${LIMITS.titleMax} characters.`,
  descriptionRequired: 'Description is required.',
  descriptionLength: `Description must be at most ${LIMITS.descriptionMax} characters.`,
  requester: 'Requester must be an email address.',
  priority: 'Choose a priority.',
  status: 'Unknown status.',
  assignee: 'Assignee must be a user id or null.',
  assigneeUnknown: 'Unknown user.',
  assigneeInactive: 'This person is no longer active and cannot be given tickets.',
  labels: 'Labels must be a list of strings.',
  labelsCount: `A ticket can have at most ${LIMITS.labelsMax} labels.`,
  commentRequired: 'Comment cannot be empty.',
  commentLength: `Comment must be at most ${LIMITS.commentMax} characters.`,
  duration: 'Enter the time spent like 1h 30m, 45m or 2h.',
  durationRange: 'Time spent must be between 1 minute and 12 hours.',
  date: 'Enter the date as YYYY-MM-DD.',
  noteLength: `Note must be at most ${LIMITS.noteMax} characters.`,
  active: 'Active must be true or false.',
} as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkTitle(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim() === '') return MESSAGES.titleRequired;
  const length = value.trim().length;
  if (length < LIMITS.titleMin || length > LIMITS.titleMax) return MESSAGES.titleLength;
  return undefined;
}

function checkDescription(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim() === '') return MESSAGES.descriptionRequired;
  if (value.length > LIMITS.descriptionMax) return MESSAGES.descriptionLength;
  return undefined;
}

function checkRequester(value: unknown): string | undefined {
  if (typeof value !== 'string' || !EMAIL.test(value.trim())) return MESSAGES.requester;
  return undefined;
}

function checkPriority(value: unknown): string | undefined {
  return PRIORITIES.includes(value as Priority) ? undefined : MESSAGES.priority;
}

function checkStatus(value: unknown): string | undefined {
  return STATUSES.includes(value as Status) ? undefined : MESSAGES.status;
}

function checkAssignee(value: unknown): string | undefined {
  if (value === null) return undefined;
  if (typeof value === 'string' && value.trim() !== '') return undefined;
  return MESSAGES.assignee;
}

function checkLabels(value: unknown): string | undefined {
  if (!Array.isArray(value) || value.some((label) => typeof label !== 'string')) {
    return MESSAGES.labels;
  }
  if (value.length > LIMITS.labelsMax) return MESSAGES.labelsCount;
  return undefined;
}

type Checks = Record<string, (value: unknown) => string | undefined>;

const TICKET_CHECKS: Checks = {
  title: checkTitle,
  description: checkDescription,
  requester: checkRequester,
  priority: checkPriority,
  assigneeId: checkAssignee,
  labels: checkLabels,
};

function run(raw: Record<string, unknown>, checks: Checks, required: string[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const [field, check] of Object.entries(checks)) {
    if (!(field in raw) || raw[field] === undefined) {
      if (required.includes(field)) {
        const message = check(undefined);
        if (message) errors[field] = message;
      }
      continue;
    }
    const message = check(raw[field]);
    if (message) errors[field] = message;
  }
  return errors;
}

export function validateTicketInput(raw: unknown): ValidationResult<TicketInput> {
  if (!isRecord(raw)) return { ok: false, errors: { body: MESSAGES.body } };
  const errors = run(raw, TICKET_CHECKS, ['title', 'description', 'requester', 'priority']);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title: (raw.title as string).trim(),
      description: raw.description as string,
      requester: (raw.requester as string).trim(),
      priority: raw.priority as Priority,
      assigneeId: (raw.assigneeId as string | null | undefined) ?? null,
      labels: (raw.labels as string[] | undefined) ?? [],
    },
  };
}

export function validateTicketPatch(raw: unknown): ValidationResult<TicketPatch> {
  if (!isRecord(raw)) return { ok: false, errors: { body: MESSAGES.body } };
  const errors = run(raw, { ...TICKET_CHECKS, status: checkStatus }, []);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const patch: TicketPatch = {};
  if (raw.title !== undefined) patch.title = (raw.title as string).trim();
  if (raw.description !== undefined) patch.description = raw.description as string;
  if (raw.requester !== undefined) patch.requester = (raw.requester as string).trim();
  if (raw.priority !== undefined) patch.priority = raw.priority as Priority;
  if (raw.assigneeId !== undefined) patch.assigneeId = raw.assigneeId as string | null;
  if (raw.labels !== undefined) patch.labels = raw.labels as string[];
  if (raw.status !== undefined) patch.status = raw.status as Status;
  return { ok: true, value: patch };
}

export function validateCommentInput(raw: unknown): ValidationResult<CommentInput> {
  if (!isRecord(raw)) return { ok: false, errors: { body: MESSAGES.body } };
  const body = raw.body;
  if (typeof body !== 'string' || body.trim() === '') {
    return { ok: false, errors: { body: MESSAGES.commentRequired } };
  }
  if (body.length > LIMITS.commentMax) {
    return { ok: false, errors: { body: MESSAGES.commentLength } };
  }
  return { ok: true, value: { body: body.trim() } };
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function isDay(value: string): boolean {
  if (!DAY.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function validateTimeEntryInput(raw: unknown): ValidationResult<TimeEntryInput & { minutes: number }> {
  if (!isRecord(raw)) return { ok: false, errors: { body: MESSAGES.body } };
  const errors: FieldErrors = {};
  const minutes = typeof raw.duration === 'string' ? parseDuration(raw.duration) : undefined;
  if (minutes === undefined) errors.duration = MESSAGES.duration;
  else if (minutes < 1 || minutes > LIMITS.entryMinutesMax) errors.duration = MESSAGES.durationRange;
  if (raw.date !== undefined && raw.date !== '' && (typeof raw.date !== 'string' || !isDay(raw.date))) {
    errors.date = MESSAGES.date;
  }
  if (raw.note !== undefined && (typeof raw.note !== 'string' || raw.note.length > LIMITS.noteMax)) {
    errors.note = MESSAGES.noteLength;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const value: TimeEntryInput & { minutes: number } = { duration: raw.duration as string, minutes: minutes! };
  if (typeof raw.date === 'string' && raw.date !== '') value.date = raw.date;
  if (typeof raw.note === 'string') value.note = raw.note.trim();
  return { ok: true, value };
}

export function validateUserPatch(raw: unknown): ValidationResult<UserPatch> {
  if (!isRecord(raw)) return { ok: false, errors: { body: MESSAGES.body } };
  if (raw.active !== undefined && typeof raw.active !== 'boolean') return { ok: false, errors: { active: MESSAGES.active } };
  return { ok: true, value: raw.active === undefined ? {} : { active: raw.active } };
}
