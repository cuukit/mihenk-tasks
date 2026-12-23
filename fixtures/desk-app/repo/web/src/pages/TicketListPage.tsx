import { useState } from 'react';
import { DEFAULT_PAGE_SIZE, type TicketQuery } from '../../../shared/query.ts';
import { useApi } from '../api/ApiContext.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { Loading } from '../components/Loading.tsx';
import { Pagination } from '../components/Pagination.tsx';
import { TicketFilters } from '../components/TicketFilters.tsx';
import { TicketTable } from '../components/TicketTable.tsx';
import { useAsync } from '../hooks/useAsync.ts';
import { Link } from '../router.tsx';

export function TicketListPage() {
  const api = useApi();
  const [query, setQuery] = useState<TicketQuery>({ sort: 'newest', page: 1 });
  const tickets = useAsync(() => api.listTickets(query), JSON.stringify(query));

  return (
    <section className="ticket-list">
      <div className="page-header">
        <h1>Tickets</h1>
        <div className="actions">
          <a href={api.exportUrl(query)} className="button" download>
            Export CSV
          </a>
          <Link to="/tickets/new" className="button">
            New ticket
          </Link>
        </div>
      </div>

      <TicketFilters value={query} onChange={setQuery} />

      {tickets.status === 'error' && <ErrorMessage error={tickets.error} />}
      {tickets.data === undefined && tickets.status === 'loading' && <Loading label="Loading tickets…" />}

      {tickets.data && tickets.data.items.length === 0 && <p className="empty">No tickets match these filters.</p>}
      {tickets.data && tickets.data.items.length > 0 && <TicketTable tickets={tickets.data.items} />}
      {tickets.data && (
        <Pagination
          page={tickets.data.page}
          pageSize={tickets.data.pageSize ?? DEFAULT_PAGE_SIZE}
          total={tickets.data.total}
          onChange={(page) => setQuery((current) => ({ ...current, page }))}
        />
      )}
    </section>
  );
}
