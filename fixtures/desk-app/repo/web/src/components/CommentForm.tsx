import { useState, type FormEvent } from 'react';
import type { Comment } from '../../../shared/types.ts';
import { validateCommentInput } from '../../../shared/validation.ts';
import { useApi } from '../api/ApiContext.tsx';
import { ApiError } from '../api/client.ts';
import { ErrorMessage } from './ErrorMessage.tsx';
import { FormField } from './FormField.tsx';

export function CommentForm({ ticketId, onPosted }: { ticketId: number; onPosted(comment: Comment): void }) {
  const api = useApi();
  const [body, setBody] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [failure, setFailure] = useState<unknown>();
  const [sending, setSending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFailure(undefined);
    const result = validateCommentInput({ body });
    if (!result.ok) {
      setFieldError(result.errors.body);
      return;
    }
    setFieldError(undefined);
    setSending(true);
    try {
      const comment = await api.addComment(ticketId, result.value);
      setBody('');
      onPosted(comment);
    } catch (error) {
      if (error instanceof ApiError && error.fields.body) setFieldError(error.fields.body);
      else setFailure(error);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="comment-form" aria-label="Add a comment" onSubmit={onSubmit} noValidate>
      <FormField label="Comment" error={fieldError}>
        {(control) => <textarea {...control} rows={3} value={body} onChange={(event) => setBody(event.target.value)} />}
      </FormField>
      {failure !== undefined && <ErrorMessage error={failure} />}
      <button type="submit" disabled={sending}>
        Post comment
      </button>
    </form>
  );
}
