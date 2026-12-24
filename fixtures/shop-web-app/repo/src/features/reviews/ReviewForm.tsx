import { useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { REVIEW_FIELD_ORDER, emptyReview, validateReview, type ReviewErrors, type ReviewValues } from './reviewValidation';

interface ReviewFormProps {
  onSubmit: (values: ReviewValues) => Promise<void>;
}

export function ReviewForm({ onSubmit }: ReviewFormProps) {
  const [values, setValues] = useState<ReviewValues>(emptyReview);
  const [errors, setErrors] = useState<ReviewErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const update = (name: keyof ReviewValues) => (event: { target: { value: string } }) => {
    setValues((current) => ({ ...current, [name]: event.target.value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validateReview(values);
    setErrors(found);
    const firstInvalid = REVIEW_FIELD_ORDER.find((name) => found[name]);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(values);
      setValues(emptyReview);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not send your review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form ref={formRef} className="review-form" noValidate onSubmit={submit} aria-label="Write a review">
      <Field label="Your name" error={errors.author}>
        {(control) => <input {...control} name="author" value={values.author} onChange={update('author')} />}
      </Field>
      <Field label="Rating" error={errors.rating}>
        {(control) => (
          <select {...control} name="rating" value={values.rating} onChange={update('rating')}>
            <option value="">Choose…</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? '1 star' : `${n} stars`}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Title" hint="Optional" error={errors.title}>
        {(control) => <input {...control} name="title" value={values.title} onChange={update('title')} />}
      </Field>
      <Field label="Review" error={errors.body}>
        {(control) => <textarea {...control} name="body" rows={4} value={values.body} onChange={update('body')} />}
      </Field>
      {submitError && (
        <p role="alert" className="error-message">
          {submitError}
        </p>
      )}
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Sending…' : 'Post review'}
      </Button>
    </form>
  );
}
