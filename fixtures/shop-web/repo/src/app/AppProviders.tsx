import { useMemo, type ReactNode } from 'react';
import { withCatalogCache } from '../api/cachedClient';
import { ApiProvider, type ApiClient } from '../api/client';
import { AnalyticsProvider } from '../analytics/AnalyticsContext';
import type { AnalyticsSink } from '../analytics/sinks';
import { ToastProvider } from '../components/Toast';
import { CartProvider } from '../features/cart/CartContext';
import { CatalogProvider } from '../features/products/CatalogContext';
import { SavedItemsProvider } from '../features/saved/SavedItemsContext';
import { ClockProvider } from './ClockContext';

interface AppProvidersProps {
  api: ApiClient;
  /** Defaults to the real clock. */
  now?: () => Date;
  analytics?: AnalyticsSink;
  children: ReactNode;
}

const realClock = () => new Date();

/** Every provider the app needs, in one place so main.tsx and tests stay in step. */
export function AppProviders({ api, now = realClock, analytics, children }: AppProvidersProps) {
  const client = useMemo(() => withCatalogCache(api, { now: () => now().getTime() }), [api, now]);
  return (
    <ClockProvider now={now}>
      <ApiProvider client={client}>
        <AnalyticsProvider sink={analytics}>
          <CatalogProvider>
            <ToastProvider>
              <CartProvider>
                <SavedItemsProvider>{children}</SavedItemsProvider>
              </CartProvider>
            </ToastProvider>
          </CatalogProvider>
        </AnalyticsProvider>
      </ApiProvider>
    </ClockProvider>
  );
}
