import { useState, type FormEvent } from 'react';
import { PRIORITY_LABELS } from '../../../shared/priority.ts';
import { PRIORITIES, type Priority, type TicketInput } from '../../../shared/types.ts';
import { validateTicketInput, type FieldErrors } from '../../../shared/validation.ts';
import { ApiError } from '../api/client.ts';
import { toTicketInput, type TicketFormValues } from '../lib/ticketFormValues.ts';
import { AssigneeSelect } from './AssigneeSelect.tsx';
import { errorText } from './ErrorMessage.tsx';
import { FormField } from './FormField.tsx';

interface TicketFormProps {
  initialValues: TicketFormValues;
  submitLabel: string;
  onSubmit(input: TicketInput): Promise<void>;
  onCancel(): void;
}

const FIX_FIELDS = 'Please fix the errors below.';

export function TicketForm({ initialValues, submitLabel, onSubmit, onCancel }: TicketFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  function set<K extends keyof TicketFormValues>(key: K, value: TicketFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const input = toTicketInput(values);
    const result = validateTicketInput(input);
    if (!result.ok) {
      setErrors(result.errors);
      setFormError(FIX_FIELDS);
      return;
    }
    setErrors({});
    setFormError(undefined);
    setSaving(true);
    try {
      await onSubmit(result.value);
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        setErrors(error.fields);
        setFormError(FIX_FIELDS);
      } else {
        setFormError(errorText(error));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="ticket-form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className="error" role="alert">
          {formError}
        </p>
      )}

      <FormField label="Title" error={errors.title}>
        {(control) => <input {...control} value={values.title} onChange={(event) => set('title', event.target.value)} />}
      </FormField>

      <FormField label="Description" error={errors.description}>
        {(control) => (
          <textarea
            {...control}
            rows={6}
            value={values.description}
            onChange={(event) => set('description', event.target.value)}
          />
        )}
      </FormField>

      <FormField label="Requester email" error={errors.requester}>
        {(control) => (
          <input
            {...control}
            type="email"
            value={values.requester}
            onChange={(event) => set('requester', event.target.value)}
          />
        )}
      </FormField>

      <FormField label="Priority" error={errors.priority}>
        {(control) => (
          <select {...control} value={values.priority} onChange={(event) => set('priority', event.target.value as Priority)}>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        )}
      </FormField>

      <FormField label="Assignee" error={errors.assigneeId}>
        {(control) => (
          <AssigneeSelect {...control} value={values.assigneeId} onChange={(value) => set('assigneeId', value)} />
        )}
      </FormField>

      <FormField label="Labels" hint="Separate labels with commas, for example: vpn, hardware">
        {(control) => <input {...control} value={values.labels} onChange={(event) => set('labels', event.target.value)} />}
      </FormField>

      <div className="actions">
        <button type="submit" disabled={saving}>
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
