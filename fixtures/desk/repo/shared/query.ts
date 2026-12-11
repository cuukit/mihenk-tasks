// How the ticket list is asked for. The web client writes these parameters and the server reads them.
import { PRIORITIES, STATUSES } from './types.ts';
import type { Priority, Status } from './types.ts';
import type { FieldErrors, ValidationResult } from './validation.ts';

export const SORT_KEYS = ['newest', 'oldest', 'updated', 'sla'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const DEFAULT_SORT: SortKey = 'newest';
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** `assignee` takes a user id, or this value for tickets nobody is assigned to. */
export const UNASSIGNED = 'none';

export interface TicketQuery {
  status?: Status;
  priority?: Priority;
  assignee?: string;
  label?: string;
  q?: string;
  sort?: SortKey;
  page?: number;
  pageSize?: number;
}

export type ParsedTicketQuery = TicketQuery & { sort: SortKey; page: number; pageSize: number };

export function toSearchParams(query: TicketQuery): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  return params;
}

function positiveInt(value: string | null): number | undefined {
  if (value === null) return undefined;
  if (!/^\d+$/.test(value)) return Number.NaN;
  return Number(value);
}

export function parseTicketQuery(params: URLSearchParams): ValidationResult<ParsedTicketQuery> {
  const errors: FieldErrors = {};
  const query: ParsedTicketQuery = { sort: DEFAULT_SORT, page: 1, pageSize: DEFAULT_PAGE_SIZE };

  const status = params.get('status');
  if (status !== null && status !== '') {
    if (STATUSES.includes(status as Status)) query.status = status as Status;
    else errors.status = 'Unknown status.';
  }

  const priority = params.get('priority');
  if (priority !== null && priority !== '') {
    if (PRIORITIES.includes(priority as Priority)) query.priority = priority as Priority;
    else errors.priority = 'Unknown priority.';
  }

  const assignee = params.get('assignee');
  if (assignee) query.assignee = assignee;

  const label = params.get('label');
  if (label) query.label = label;

  const q = params.get('q');
  if (q && q.trim() !== '') query.q = q.trim();

  const sort = params.get('sort');
  if (sort !== null && sort !== '') {
    if (SORT_KEYS.includes(sort as SortKey)) query.sort = sort as SortKey;
    else errors.sort = 'Unknown sort order.';
  }

  const page = positiveInt(params.get('page'));
  if (page !== undefined) {
    if (Number.isNaN(page) || page < 1) errors.page = 'Page must be a positive whole number.';
    else query.page = page;
  }

  const pageSize = positiveInt(params.get('pageSize'));
  if (pageSize !== undefined) {
    if (Number.isNaN(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
      errors.pageSize = `Page size must be between 1 and ${MAX_PAGE_SIZE}.`;
    } else {
      query.pageSize = pageSize;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: query };
}
