import { useState, type FormEvent } from 'react';
import type { TicketTime, TimeEntry } from '../../../shared/types.ts';
import { validateTimeEntryInput, type FieldErrors } from '../../../shared/validation.ts';
import { useApi } from '../api/ApiContext.tsx';
import { ApiError } from '../api/client.ts';
import { useUserName } from '../hooks/useUsers.tsx';
import { formatDay, formatDuration } from '../lib/format.ts';
import { billableOf, todayIso } from '../lib/time.ts';
import { ErrorMessage } from './ErrorMessage.tsx';
import { FormField } from './FormField.tsx';

const MINUTE = 60_000;

function EntryItem({ entry, mine, onRemove }: { entry: TimeEntry; mine: boolean; onRemove(): void }) {
  const who = useUserName(entry.userId);
  const spent = formatDuration(entry.minutes * MINUTE);
  return (
    <li>
      {who} · {formatDay(entry.date)} · {spent}
      {entry.note && ` · ${entry.note}`}
      {mine && (
        <button type="button" className="link-button" onClick={onRemove} aria-label={`Remove ${spent} on ${formatDay(entry.date)}`}>
          Remove
        </button>
      )}
    </li>
  );
}

interface TimeLogProps {
  ticketId: number;
  time: TicketTime;
  onChange(): void;
}

export function TimeLog({ ticketId, time, onChange }: TimeLogProps) {
  const api = useApi();
  const [duration, setDuration] = useState('');
  const [date, setDate] = useState(todayIso);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<unknown>();
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFailure(undefined);
    const input = { duration, date, note };
    const result = validateTimeEntryInput(input);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await api.logTime(ticketId, input);
      setDuration('');
      setNote('');
      onChange();
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) setErrors(error.fields);
      else setFailure(error);
    } finally {
      setSaving(false);
    }
  }

  async function remove(entry: TimeEntry) {
    setFailure(undefined);
    try {
      await api.removeTimeEntry(ticketId, entry.id);
      onChange();
    } catch (error) {
      setFailure(error);
    }
  }

  return (
    <>
      {time.entries.length === 0 ? (
        <p className="empty">No time logged yet.</p>
      ) : (
        <>
          <ul className="time-entries" aria-label="Time entries">
            {time.entries.map((entry) => (
              <EntryItem key={entry.id} entry={entry} mine={entry.userId === api.userId} onRemove={() => remove(entry)} />
            ))}
          </ul>
          <p className="time-total">
            Total: {formatDuration(time.totalMinutes * MINUTE)} · Billable: {formatDuration(billableOf(time.totalMinutes) * MINUTE)}
          </p>
        </>
      )}
      {failure !== undefined && <ErrorMessage error={failure} />}

      <form className="time-form" aria-label="Log time" onSubmit={onSubmit} noValidate>
        <FormField label="Time spent" hint="For example 1h 30m or 45m" error={errors.duration}>
          {(control) => <input {...control} value={duration} onChange={(event) => setDuration(event.target.value)} />}
        </FormField>
        <FormField label="Date" error={errors.date}>
          {(control) => <input {...control} type="date" value={date} onChange={(event) => setDate(event.target.value)} />}
        </FormField>
        <FormField label="Note" error={errors.note}>
          {(control) => <input {...control} value={note} onChange={(event) => setNote(event.target.value)} />}
        </FormField>
        <button type="submit" disabled={saving}>
          Log time
        </button>
      </form>
    </>
  );
}
