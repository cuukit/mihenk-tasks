import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useApi } from '../../api/client';
import type { Product } from '../../api/types';
import { useAsync } from '../../hooks/useAsync';

interface CatalogValue {
  /** The storefront listing; empty until it has loaded. */
  products: Product[];
  ready: boolean;
  find: (productId: string) => Product | undefined;
}

const CatalogContext = createContext<CatalogValue | null>(null);

/**
 * The storefront listing, loaded once per visit, for the small widgets that
 * need product names and prices without a loading state of their own (saved
 * items, recently viewed). Pages that show the listing itself load it through
 * `useApi()` like any other page.
 */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const [state] = useAsync(() => api.listProducts(), [api]);
  const value = useMemo<CatalogValue>(() => {
    const products = state.status === 'success' ? state.data : [];
    return { products, ready: state.status === 'success', find: (id) => products.find((p) => p.id === id) };
  }, [state]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogValue {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('useCatalog must be used inside <CatalogProvider>');
  return value;
}
