import type { Review } from '../../api/types';
import { Stars } from '../../components/Stars';
import { formatDate } from '../../utils/dates';

export function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return <p className="muted">No reviews yet. Be the first to write one.</p>;
  return (
    <ul className="review-list" aria-label="Reviews">
      {reviews.map((review) => (
        <li key={review.id} className="review">
          <article aria-label={`Review by ${review.author}`}>
            <p className="review__meta">
              <Stars rating={review.rating} /> <strong>{review.author}</strong>,{' '}
              <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
            </p>
            {review.title && <h3 className="review__title">{review.title}</h3>}
            <p>{review.body}</p>
          </article>
        </li>
      ))}
    </ul>
  );
}
