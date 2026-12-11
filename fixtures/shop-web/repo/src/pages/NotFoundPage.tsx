import { Link } from 'react-router';
import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState title="Page not found">
      <p>
        <Link to="/products">Go to the shop</Link>
      </p>
    </EmptyState>
  );
}
