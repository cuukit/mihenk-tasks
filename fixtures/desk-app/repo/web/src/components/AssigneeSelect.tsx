import { useEffect } from 'react';
import type { ControlProps } from './FormField.tsx';
import { useUsers } from '../hooks/useUsers.tsx';

interface AssigneeSelectProps extends ControlProps {
  value: string | null;
  onChange(value: string | null): void;
}

/** Offers the people who can take tickets now. */
export function AssigneeSelect({ value, onChange, ...control }: AssigneeSelectProps) {
  const { activeUsers, loaded } = useUsers();

  // Keep the value one of the options, so what gets saved is what the select shows.
  useEffect(() => {
    if (loaded && value !== null && !activeUsers.some((user) => user.id === value)) onChange(null);
  }, [loaded, value, activeUsers, onChange]);

  return (
    <select {...control} value={value ?? ''} onChange={(event) => onChange(event.target.value || null)}>
      <option value="">Unassigned</option>
      {activeUsers.map((user) => (
        <option key={user.id} value={user.id}>
          {user.name}
        </option>
      ))}
    </select>
  );
}
