import { useEffect, useMemo, useState } from 'react';
import { useApi } from '../../api/client';
import { useAnalytics } from '../../analytics/AnalyticsContext';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Spinner } from '../../components/Spinner';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { pluralize } from '../../utils/strings';
import { ProductCard } from './ProductCard';
import { ProductFilters } from './ProductFilters';
import { defaultQuery, filterProducts, sortProducts, type ProductQuery } from './productQuery';
import './products.css';

export function ProductListPage() {
  const api = useApi();
  const [state] = useAsync(() => Promise.all([api.listProducts(), api.listCategories()]), [api]);
  const [query, setQuery] = useState<ProductQuery>(defaultQuery);
  const search = useDebouncedValue(query.search, 200);
  const { track } = useAnalytics();
  useDocumentTitle('Products');

  const [products, categories] = state.status === 'success' ? state.data : [[], []];

  const visible = useMemo(
    () => sortProducts(filterProducts(products, { search, category: query.category }, categories), query.sort),
    [products, categories, search, query.category, query.sort],
  );

  const loaded = state.status === 'success';
  const resultCount = visible.length;
  useEffect(() => {
    if (loaded && search.trim() !== '') track({ name: 'search', query: search.trim(), results: resultCount });
    // Only a settled search is worth an event, not every result-count change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, loaded]);

  return (
    <div className="product-list-page">
      <h1>Products</h1>
      <ProductFilters query={query} categories={categories} onChange={setQuery} />
      {state.status === 'loading' && <Spinner label="Loading products…" />}
      {state.status === 'error' && <ErrorMessage error={state.error} />}
      {state.status === 'success' && (
        <>
          <p className="muted" aria-live="polite">
            {pluralize(visible.length, 'product')}
          </p>
          <ul className="product-grid" aria-label="Products">
            {visible.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categories.find((c) => c.id === product.category)?.name ?? ''}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
