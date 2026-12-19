// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { billableMinutes } from '../../shared/billing.ts';
import { billingReport, entriesOf, startServer, type TestServer } from './support.ts';

describe('time logged before non-billable time existed', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: true });
  });

  afterEach(async () => {
    await server.close();
  });

  it('comes back billable and is still billed', async () => {
    let checked = 0;
    for (const ticketId of [1, 2, 4]) {
      const entries = await entriesOf(server, ticketId);
      expect(entries.length).toBeGreaterThan(0);
      for (const entry of entries) expect(entry.billable, `entry ${entry.id}`).toBe(true);

      const month = entries[0].date.slice(0, 7);
      const inMonth = entries.filter((entry) => entry.date.startsWith(month)).map((entry) => ({ minutes: entry.minutes }));
      const report = await billingReport(server, month);
      const row = report.rows.find((r) => r.ticketId === ticketId);
      expect(row, `ticket ${ticketId} in ${month}`).toBeDefined();
      expect(row!.billableMinutes).toBe(billableMinutes(inMonth));
      checked += 1;
    }
    expect(checked).toBe(3);
  });
});
