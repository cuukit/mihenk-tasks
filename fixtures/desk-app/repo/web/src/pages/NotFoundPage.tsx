import { Link } from '../router.tsx';

export function NotFoundPage() {
  return (
    <section>
      <h1>Page not found</h1>
      <p>
        <Link to="/tickets">Go to the tickets</Link>
      </p>
    </section>
  );
}
