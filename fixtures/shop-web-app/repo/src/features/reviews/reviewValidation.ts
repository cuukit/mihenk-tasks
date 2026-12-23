import { isBlank } from '../../utils/validation';

export interface ReviewValues {
  author: string;
  /** "" until a star is picked. */
  rating: string;
  title: string;
  body: string;
}

export type ReviewErrors = Partial<Record<keyof ReviewValues, string>>;

export const emptyReview: ReviewValues = { author: '', rating: '', title: '', body: '' };

export const REVIEW_FIELD_ORDER: Array<keyof ReviewValues> = ['author', 'rating', 'title', 'body'];

export const MIN_REVIEW_LENGTH = 20;

export function validateReview(values: ReviewValues): ReviewErrors {
  const errors: ReviewErrors = {};
  if (isBlank(values.author)) errors.author = 'Enter your name';
  if (values.rating === '') errors.rating = 'Choose a rating';
  if (values.body.trim().length < MIN_REVIEW_LENGTH) {
    errors.body = `Write at least ${MIN_REVIEW_LENGTH} characters`;
  }
  return errors;
}
