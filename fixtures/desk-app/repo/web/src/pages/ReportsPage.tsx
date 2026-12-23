// The reports page predates useApi()/useAsync() and still loads its data itself.
// It works, so it has not been rewritten; new pages follow the conventions in CONTRIBUTING.md.
import { Component, type ChangeEvent, type ContextType } from 'react';
import { formatHours } from '../../../shared/billing.ts';
import { PRIORITY_LABELS } from '../../../shared/priority.ts';
import type { BillingReport, SlaReport, WorkloadReport } from '../../../shared/reports.ts';
import { MONTH_PATTERN } from '../../../shared/reports.ts';
import { ApiContext } from '../api/ApiContext.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { Loading } from '../components/Loading.tsx';
import { formatDuration } from '../lib/format.ts';
import { Link } from '../router.tsx';

function thisMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

interface State {
  month: string;
  loading: boolean;
  failure?: unknown;
  sla?: SlaReport;
  billing?: BillingReport;
  workload?: WorkloadReport;
}

export class ReportsPage extends Component<object, State> {
  static contextType = ApiContext;
  declare context: ContextType<typeof ApiContext>;

  state: State = { month: thisMonth(), loading: true };
  private request = 0;

  componentDidMount() {
    this.load();
  }

  componentDidUpdate(_props: object, previous: State) {
    if (previous.month !== this.state.month) this.load();
  }

  componentWillUnmount() {
    this.request += 1;
  }

  load() {
    const api = this.context!;
    const month = this.state.month;
    const request = ++this.request;
    this.setState({ loading: true, failure: undefined });
    Promise.all([api.getSlaReport(month), api.getBillingReport(month), api.getWorkloadReport(month)]).then(
      ([sla, billing, workload]) => {
        if (request === this.request) this.setState({ loading: false, sla, billing, workload });
      },
      (failure: unknown) => {
        if (request === this.request) this.setState({ loading: false, failure });
      },
    );
  }

  onMonth = (event: ChangeEvent<HTMLInputElement>) => {
    if (MONTH_PATTERN.test(event.target.value)) this.setState({ month: event.target.value });
  };

  render() {
    const { month, loading, failure, sla, billing, workload } = this.state;
    return (
      <section className="reports">
        <h1>Reports</h1>
        <label className="month">
          Month
          <input type="month" value={month} onChange={this.onMonth} />
        </label>
        {failure !== undefined && <ErrorMessage error={failure} />}
        {loading && <Loading label="Loading reports…" />}

        {sla && (
          <section aria-labelledby="sla-report">
            <h2 id="sla-report">SLA</h2>
            <table aria-label="SLA by priority">
              <thead>
                <tr>
                  <th scope="col">Priority</th>
                  <th scope="col">Resolved</th>
                  <th scope="col">Met</th>
                  <th scope="col">Breached</th>
                </tr>
              </thead>
              <tbody>
                {sla.rows.map((row) => (
                  <tr key={row.priority}>
                    <th scope="row">{PRIORITY_LABELS[row.priority]}</th>
                    <td>{row.resolved}</td>
                    <td>{row.met}</td>
                    <td>{row.breached}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {billing && (
          <section aria-labelledby="billing-report">
            <h2 id="billing-report">Billing</h2>
            {billing.rows.length === 0 ? (
              <p className="empty">No time was logged in this month.</p>
            ) : (
              <table aria-label="Billable hours by ticket">
                <thead>
                  <tr>
                    <th scope="col">Ticket</th>
                    <th scope="col">Requester</th>
                    <th scope="col">Billable hours</th>
                  </tr>
                </thead>
                <tbody>
                  {billing.rows.map((row) => (
                    <tr key={row.ticketId}>
                      <th scope="row">
                        <Link to={`/tickets/${row.ticketId}`}>{row.title}</Link>
                      </th>
                      <td>{row.requester}</td>
                      <td>{formatHours(row.billableMinutes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p>Total billable: {formatHours(billing.totalBillableMinutes)} hours</p>
          </section>
        )}

        {workload && (
          <section aria-labelledby="workload-report">
            <h2 id="workload-report">Workload</h2>
            <table aria-label="Workload by person">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Open tickets</th>
                  <th scope="col">Breached</th>
                  <th scope="col">Logged this month</th>
                </tr>
              </thead>
              <tbody>
                {workload.rows.map((row) => (
                  <tr key={row.userId}>
                    <th scope="row">{row.name}</th>
                    <td>{row.open}</td>
                    <td>{row.breached}</td>
                    <td>{formatDuration(row.minutesThisMonth * 60_000)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </section>
    );
  }
}
