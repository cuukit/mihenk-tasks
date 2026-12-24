import type { Summary } from '../../../shared/types.ts';
import { useApi } from '../api/ApiContext.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { Loading } from '../components/Loading.tsx';
import { useAsync } from '../hooks/useAsync.ts';
import { formatDateTime } from '../lib/format.ts';

const TILES: Array<[keyof Summary, string]> = [
  ['open', 'Open'],
  ['inProgress', 'In progress'],
  ['unassigned', 'Unassigned'],
  ['dueSoon', 'Due soon'],
  ['breached', 'Breached'],
];

export function DashboardPage() {
  const api = useApi();
  const summary = useAsync(() => api.getSummary(), 'summary');

  return (
    <section>
      <div className="page-header">
        <h1>Dashboard</h1>
        <button type="button" onClick={summary.reload}>
          Refresh
        </button>
      </div>
      {summary.status === 'error' && <ErrorMessage error={summary.error} />}
      {summary.data === undefined && summary.status === 'loading' && <Loading label="Loading the numbers…" />}
      {summary.data && (
        <>
          <ul className="tiles" aria-label="Tickets that are not done">
            {TILES.map(([key, label]) => (
              <li key={key} className={`tile tile-${key}`}>
                <strong>{summary.data![key]}</strong> {label}
              </li>
            ))}
          </ul>
          <p className="as-of">Updated {formatDateTime(new Date().toISOString())}</p>
        </>
      )}
    </section>
  );
}
