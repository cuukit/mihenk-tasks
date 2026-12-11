import { plural } from '../lib/format.ts';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onChange(page: number): void;
}

export function Pagination({ page, pageSize, total, onChange }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        Previous page
      </button>
      <span>
        Page {page} of {pages} · {plural(total, 'ticket', 'tickets')}
      </span>
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= pages}>
        Next page
      </button>
    </nav>
  );
}
