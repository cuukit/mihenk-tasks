import { useApi } from '../../api/client';
import { useAnalytics } from '../../analytics/AnalyticsContext';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Spinner } from '../../components/Spinner';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks/useAsync';
import { ReviewForm } from './ReviewForm';
import { ReviewList } from './ReviewList';
import type { ReviewValues } from './reviewValidation';
import './reviews.css';

export function ProductReviews({ productId }: { productId: string }) {
  const api = useApi();
  const toast = useToast();
  const { track } = useAnalytics();
  const [state, setReviews] = useAsync(() => api.listReviews(productId), [api, productId]);

  const submit = async (values: ReviewValues) => {
    const rating = Number(values.rating);
    const review = await api.createReview({ productId, author: values.author, rating, title: values.title, body: values.body });
    setReviews((current) => [review, ...current]);
    track({ name: 'review_submitted', productId, rating });
    toast.show('Thanks for your review');
  };

  return (
    <section className="product-reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="section-title">
        Reviews
      </h2>
      {state.status === 'loading' && <Spinner label="Loading reviews…" />}
      {state.status === 'error' && <ErrorMessage error={state.error} />}
      {state.status === 'success' && <ReviewList reviews={state.data} />}
      <h3 className="section-title">Write a review</h3>
      <ReviewForm onSubmit={submit} />
    </section>
  );
}
