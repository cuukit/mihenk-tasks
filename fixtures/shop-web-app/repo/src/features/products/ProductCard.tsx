import { Link } from 'react-router';
import type { Product } from '../../api/types';
import { useAnalytics } from '../../analytics/AnalyticsContext';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { useToast } from '../../components/Toast';
import { formatMoney } from '../../utils/money';
import { stockBadge, stockLevel } from '../../utils/stock';
import { useCart } from '../cart/CartContext';

export function ProductCard({ product, categoryName }: { product: Product; categoryName: string }) {
  const { dispatch } = useCart();
  const { track } = useAnalytics();
  const toast = useToast();
  const outOfStock = product.stock === 0;
  const badge = stockBadge(product.stock);

  return (
    <li className="product-card">
      <article aria-labelledby={`product-${product.id}`}>
        <h3 id={`product-${product.id}`} className="product-card__name">
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h3>
        <p className="product-card__category">{categoryName}</p>
        <p className="product-card__price">{formatMoney(product.price)}</p>
        <p className="product-card__rating" aria-label={`Rated ${product.rating} out of 5`}>
          ★ {product.rating.toFixed(1)}
        </p>
        {badge && <Badge tone={stockLevel(product.stock) === 'out' ? 'muted' : 'warning'}>{badge}</Badge>}
        <Button
          variant="primary"
          size="sm"
          disabled={outOfStock}
          aria-label={`Add ${product.name} to cart`}
          onClick={() => {
            dispatch({ type: 'add', product, quantity: 1 });
            track({ name: 'add_to_cart', productId: product.id, quantity: 1, source: 'list' });
            toast.show(`Added ${product.name} to your cart`);
          }}
        >
          Add to cart
        </Button>
      </article>
    </li>
  );
}
