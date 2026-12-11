import { useState, type FormEvent } from 'react';
import { PRIORITY_LABELS } from '../../../shared/priority.ts';
import { SORT_KEYS, UNASSIGNED, type SortKey, type TicketQuery } from '../../../shared/query.ts';
import { STATUS_LABELS } from '../../../shared/status.ts';
import { PRIORITIES, STATUSES, type Priority, type Status } from '../../../shared/types.ts';
import { useUsers } from '../hooks/useUsers.tsx';

const SORT_LABELS: Record<SortKey, string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  updated: 'Recently updated',
  sla: 'SLA target, soonest first',
};

interface TicketFiltersProps {
  value: TicketQuery;
  onChange(value: TicketQuery): void;
}

export function TicketFilters({ value, onChange }: TicketFiltersProps) {
  const { users } = useUsers();
  const [text, setText] = useState(value.q ?? '');

  function update(patch: Partial<TicketQuery>) {
    onChange({ ...value, ...patch, page: 1 });
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    update({ q: text.trim() || undefined });
  }

  return (
    <form className="filters" role="search" aria-label="Filter tickets" onSubmit={onSearch}>
      <label>
        Search
        <input type="search" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <button type="submit">Search</button>

      <label>
        Status
        <select
          value={value.status ?? ''}
          onChange={(event) => update({ status: (event.target.value || undefined) as Status | undefined })}
        >
          <option value="">Any status</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>

      <label>
        Priority
        <select
          value={value.priority ?? ''}
          onChange={(event) => update({ priority: (event.target.value || undefined) as Priority | undefined })}
        >
          <option value="">Any priority</option>
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </select>
      </label>

      <label>
        Assignee
        <select value={value.assignee ?? ''} onChange={(event) => update({ assignee: event.target.value || undefined })}>
          <option value="">Anyone</option>
          <option value={UNASSIGNED}>Unassigned</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.active ? user.name : `${user.name} (left)`}
            </option>
          ))}
        </select>
      </label>

      <label>
        Sort by
        <select value={value.sort ?? 'newest'} onChange={(event) => update({ sort: event.target.value as SortKey })}>
          {SORT_KEYS.map((key) => (
            <option key={key} value={key}>
              {SORT_LABELS[key]}
            </option>
          ))}
        </select>
      </label>
    </form>
  );
}
