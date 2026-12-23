import { toSearchParams, type TicketQuery } from '../../../shared/query.ts';
import type { BillingReport, SlaReport, WorkloadReport } from '../../../shared/reports.ts';
import type {
  ActivityEvent,
  ApiErrorBody,
  Comment,
  CommentInput,
  OutboxEmail,
  Page,
  PortalTicket,
  Summary,
  Ticket,
  TicketInput,
  TicketPatch,
  TicketSummary,
  TicketTime,
  TimeEntry,
  TimeEntryInput,
  User,
  UserPatch,
} from '../../../shared/types.ts';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export interface ApiClientOptions {
  /** Origin of the API; empty for the same origin as the page. */
  baseUrl?: string;
  /** Sent as X-User-Id; the acting user for comments. */
  userId?: string | null;
  fetch?: typeof fetch;
}

export interface ApiClient {
  readonly userId: string | null;
  listTickets(query?: TicketQuery): Promise<Page<TicketSummary>>;
  getTicket(id: number): Promise<Ticket>;
  createTicket(input: TicketInput): Promise<Ticket>;
  updateTicket(id: number, patch: TicketPatch): Promise<Ticket>;
  listComments(ticketId: number): Promise<Comment[]>;
  addComment(ticketId: number, input: CommentInput): Promise<Comment>;
  listActivity(ticketId: number): Promise<ActivityEvent[]>;
  getTime(ticketId: number): Promise<TicketTime>;
  logTime(ticketId: number, input: TimeEntryInput): Promise<TimeEntry>;
  removeTimeEntry(ticketId: number, entryId: number): Promise<void>;
  listUsers(): Promise<User[]>;
  updateUser(id: string, patch: UserPatch): Promise<User>;
  listLabels(): Promise<string[]>;
  getSummary(): Promise<Summary>;
  listOutbox(): Promise<OutboxEmail[]>;
  /** The ticket as its requester sees it on the portal. */
  getPortalTicket(ticketId: number, requester: string): Promise<PortalTicket>;
  getSlaReport(month: string): Promise<SlaReport>;
  getBillingReport(month: string): Promise<BillingReport>;
  getWorkloadReport(month: string): Promise<WorkloadReport>;
  /** Where the browser downloads the list as CSV: the same filters and order, every page. */
  exportUrl(query: TicketQuery): string;
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  return typeof value === 'object' && value !== null && 'error' in value;
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const baseUrl = (options.baseUrl ?? '').replace(/\/$/, '');
  const userId = options.userId ?? null;
  const doFetch = options.fetch ?? ((input, init) => fetch(input, init));

  async function request<T>(method: string, path: string, body?: unknown, extraHeaders: Record<string, string> = {}): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json', ...extraHeaders };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (userId) headers['X-User-Id'] = userId;

    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(0, 'network_error', 'Could not reach the server.');
    }

    const text = await response.text();
    let data: unknown;
    try {
      data = text === '' ? undefined : JSON.parse(text);
    } catch {
      data = undefined;
    }

    if (!response.ok) {
      if (isErrorBody(data)) {
        throw new ApiError(response.status, data.error.code, data.error.message, data.error.fields);
      }
      throw new ApiError(response.status, 'http_error', `Request failed with status ${response.status}.`);
    }
    return data as T;
  }

  return {
    userId,
    listTickets(query = {}) {
      const params = toSearchParams(query).toString();
      return request('GET', `/api/tickets${params ? `?${params}` : ''}`);
    },
    getTicket: (id) => request('GET', `/api/tickets/${id}`),
    createTicket: (input) => request('POST', '/api/tickets', input),
    updateTicket: (id, patch) => request('PATCH', `/api/tickets/${id}`, patch),
    listComments: (ticketId) => request('GET', `/api/tickets/${ticketId}/comments`),
    addComment: (ticketId, input) => request('POST', `/api/tickets/${ticketId}/comments`, input),
    listActivity: (ticketId) => request('GET', `/api/tickets/${ticketId}/activity`),
    getTime: (ticketId) => request('GET', `/api/tickets/${ticketId}/time`),
    logTime: (ticketId, input) => request('POST', `/api/tickets/${ticketId}/time`, input),
    removeTimeEntry: (ticketId, entryId) => request('DELETE', `/api/tickets/${ticketId}/time/${entryId}`),
    listUsers: () => request('GET', '/api/users'),
    updateUser: (id, patch) => request('PATCH', `/api/users/${encodeURIComponent(id)}`, patch),
    listLabels: () => request('GET', '/api/labels'),
    getSummary: () => request('GET', '/api/summary'),
    listOutbox: () => request('GET', '/api/outbox'),
    getPortalTicket: (ticketId, requester) =>
      request('GET', `/api/portal/tickets/${ticketId}`, undefined, { 'X-Requester-Email': requester }),
    getSlaReport: (month) => request('GET', `/api/reports/sla?month=${encodeURIComponent(month)}`),
    getBillingReport: (month) => request('GET', `/api/reports/billing?month=${encodeURIComponent(month)}`),
    getWorkloadReport: (month) => request('GET', `/api/reports/workload?month=${encodeURIComponent(month)}`),
    exportUrl(query) {
      const { page: _page, pageSize: _pageSize, ...rest } = query;
      const params = toSearchParams(rest).toString();
      return `${baseUrl}/api/tickets/export.csv${params ? `?${params}` : ''}`;
    },
  };
}
