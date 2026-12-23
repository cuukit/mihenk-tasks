import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useApi } from '../../api/client';
import { ApiError } from '../../api/types';
import { useAnalytics } from '../../analytics/AnalyticsContext';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { QuantityInput } from '../../components/QuantityInput';
import { Spinner } from '../../components/Spinner';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatMoney } from '../../utils/money';
import { useCart } from '../cart/CartContext';
import { RETURN_WINDOW_DAYS } from '../orders/returns';
import { ProductReviews } from '../reviews/ProductReviews';
import { SaveForLaterButton } from '../saved/SaveForLaterButton';
import { DispatchNote } from '../shipping/DispatchNote';
import { Breadcrumbs } from './Breadcrumbs';
import { useCatalog } from './CatalogContext';
import { RecentlyViewed } from './RecentlyViewed';
import { useRecentlyViewed } from './recentlyViewedStore';
import './products.css';

export function ProductDetailPage() {
  const { productId = '' } = useParams();
  const api = useApi();
  const { dispatch } = useCart();
  const { track } = useAnalytics();
  const toast = useToast();
  const [state] = useAsync(() => api.getProduct(productId), [api, productId]);
  const [categoriesState] = useAsync(() => api.listCategories(), [api]);
  const { products: catalogProducts } = useCatalog();
  const [recentIds, recordView] = useRecentlyViewed();
  const [quantity, setQuantity] = useState(1);
  useDocumentTitle(state.status === 'success' ? state.data.name : undefined);

  const viewedId = state.status === 'success' ? state.data.id : null;
  useEffect(() => {
    if (!viewedId) return;
    track({ name: 'product_viewed', productId: viewedId });
    recordView(viewedId);
  }, [viewedId, track, recordView]);

  if (state.status === 'loading') return <Spinner />;
  if (state.status === 'error') {
    if (state.error instanceof ApiError && state.error.status === 404) {
      return (
        <EmptyState title="Product not found">
          <p>
            <Link to="/products">Back to products</Link>
          </p>
        </EmptyState>
      );
    }
    return <ErrorMessage error={state.error} />;
  }

  const product = state.data;
  const outOfStock = product.stock === 0;
  const categories = categoriesState.status === 'success' ? categoriesState.data : [];
  const categoryName = categories.find((c) => c.id === product.category)?.name;

  return (
    <article className="product-detail">
      <p>
        <Link to="/products">← Back to products</Link>
      </p>
      <Breadcrumbs categoryName={categoryName} current={product.name} />
      <h1>{product.name}</h1>
      <p className="product-detail__price">{formatMoney(product.price)}</p>
      <p className={outOfStock ? 'badge badge--muted' : 'product-detail__stock'}>
        {outOfStock ? 'Out of stock' : `In stock (${product.stock} left)`}
      </p>
      <p>{product.description}</p>
      {!outOfStock && (
        <div className="product-detail__buy">
          <QuantityInput label="Quantity" value={quantity} max={product.stock} onChange={setQuantity} />
          <Button
            variant="primary"
            onClick={() => {
              dispatch({ type: 'add', product, quantity });
              track({ name: 'add_to_cart', productId: product.id, quantity, source: 'detail' });
              toast.show(`Added ${product.name} to your cart`);
            }}
          >
            Add to cart
          </Button>
          <SaveForLaterButton product={product} />
        </div>
      )}
      {outOfStock && <SaveForLaterButton product={product} />}
      <div className="product-detail__promises">
        {!outOfStock && <DispatchNote />}
        <p>
          <Link to="/returns">Free {RETURN_WINDOW_DAYS}-day returns</Link>
        </p>
      </div>
      <ProductReviews productId={product.id} />
      <RecentlyViewed ids={recentIds} products={catalogProducts} exclude={product.id} />
    </article>
  );
}
