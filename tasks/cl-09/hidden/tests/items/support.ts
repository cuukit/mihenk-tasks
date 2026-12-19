// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
// Shared by the item tests: a server without demo data, and time logged through the API.
import { apiRequest, createTicket, startServer, type TestServer } from '../support/harness.tsx';

export { apiRequest, createTicket, startServer, type TestServer };

/** Logs time through the API and returns the entry; throws unless it is created. */
export async function logTime(server: TestServer, ticketId: number, body: Record<string, unknown>, userId = 'u1') {
  const res = await apiRequest(server, 'POST', `/api/tickets/${ticketId}/time`, body, { userId });
  if (res.status !== 201) throw new Error(`Logging time failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

export async function entriesOf(server: TestServer, ticketId: number): Promise<any[]> {
  return (await apiRequest(server, 'GET', `/api/tickets/${ticketId}/time`)).body.entries;
}

export async function billingReport(server: TestServer, month: string) {
  const res = await apiRequest(server, 'GET', `/api/reports/billing?month=${month}`);
  if (res.status !== 200) throw new Error(`The billing report failed: ${res.status}`);
  return res.body as { month: string; rows: Array<{ ticketId: number; billableMinutes: number }>; totalBillableMinutes: number };
}

/** The portal's view of a ticket, as its requester. */
export async function portalView(server: TestServer, ticketId: number, requester: string) {
  const response = await fetch(`${server.baseUrl}/api/portal/tickets/${ticketId}`, { headers: { 'X-Requester-Email': requester } });
  return { status: response.status, body: await response.json() };
}
