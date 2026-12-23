import { Link } from 'react-router';
import type { Product } from '../../api/types';
import { useAnalytics } from '../../analytics/AnalyticsContext';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { useToast } from '../../components/Toast';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatPrice, toDollars } from '../../utils/legacyFormat';
import { pluralize } from '../../utils/strings';
import { useCart } from '../cart/CartContext';
import { useCatalog } from '../products/CatalogContext';
import { priceDrop, savedTotal } from './savedItems';
import { useSavedItems } from './SavedItemsContext';
import './saved.css';

export function SavedPage() {
  const { items, remove } = useSavedItems();
  const { dispatch } = useCart();
  const { track } = useAnalytics();
  const toast = useToast();
  const catalog = useCatalog();
  useDocumentTitle('Saved for later');

  if (items.length === 0) {
    return (
      <EmptyState title="Nothing saved yet">
        <p>
          <Link to="/products">Browse products</Link>
        </p>
      </EmptyState>
    );
  }

  const current = (productId: string): Product | undefined => catalog.find(productId);
  const loaded = catalog.ready;

  const moveToCart = (product: Product) => {
    dispatch({ type: 'add', product, quantity: 1 });
    track({ name: 'add_to_cart', productId: product.id, quantity: 1, source: 'saved' });
    remove(product.id);
    toast.show(`Moved ${product.name} to your cart`);
  };

  return (
    <div className="saved-page">
      <h1>Saved for later</h1>
      <ul className="saved-list" aria-label="Saved items">
        {items.map((item) => {
          const product = current(item.productId);
          const drop = product ? priceDrop(item, product.price) : null;
          const unavailable = loaded && (!product || product.stock === 0);
          return (
            <li key={item.productId} className="saved-item">
              <div className="saved-item__info">
                <Link to={`/products/${item.productId}`} className="saved-item__name">
                  {item.name}
                </Link>
                <span className="saved-item__price">{formatPrice(product ? toDollars(product.price) : item.price)}</span>
                {drop && (
                  <span className="saved-item__drop">
                    <Badge tone="success">Price dropped</Badge> Was {formatPrice(drop.was)}
                  </span>
                )}
                {unavailable && <span className="muted">{product ? 'Out of stock' : 'No longer available'}</span>}
              </div>
              <span className="saved-item__actions">
                <Button
                  size="sm"
                  variant="primary"
                  aria-label={`Move ${item.name} to cart`}
                  disabled={!product || product.stock === 0}
                  onClick={() => product && moveToCart(product)}
                >
                  Move to cart
                </Button>
                <Button size="sm" variant="link" aria-label={`Remove ${item.name}`} onClick={() => remove(item.productId)}>
                  Remove
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
      {loaded && (
        <p className="saved-page__total">
          {pluralize(items.length, 'item')}, {formatPrice(savedTotal(items, (id) => current(id)?.price))} at today’s
          prices.
        </p>
      )}
    </div>
  );
}
