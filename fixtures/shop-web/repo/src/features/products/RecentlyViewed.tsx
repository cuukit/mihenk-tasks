import { Link } from 'react-router';
import type { Product } from '../../api/types';
import { formatMoney } from '../../utils/money';

interface RecentlyViewedProps {
  ids: string[];
  products: Product[];
  /** Leave out the product being looked at. */
  exclude?: string;
}

export function RecentlyViewed({ ids, products, exclude }: RecentlyViewedProps) {
  const shown = ids
    .filter((id) => id !== exclude)
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => p !== undefined)
    .slice(0, 4);
  if (shown.length === 0) return null;
  return (
    <section className="recently-viewed" aria-labelledby="recently-viewed-title">
      <h2 id="recently-viewed-title" className="section-title">
        Recently viewed
      </h2>
      <ul className="recently-viewed__list">
        {shown.map((product) => (
          <li key={product.id}>
            <Link to={`/products/${product.id}`}>{product.name}</Link> <span className="muted">{formatMoney(product.price)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
