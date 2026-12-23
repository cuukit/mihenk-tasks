import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useClock } from '../app/ClockContext';
import type { AnalyticsEvent } from './events';
import { noopSink, type AnalyticsSink } from './sinks';

interface AnalyticsValue {
  track: (event: AnalyticsEvent) => void;
}

const AnalyticsContext = createContext<AnalyticsValue | null>(null);

export function AnalyticsProvider({ sink = noopSink, children }: { sink?: AnalyticsSink; children: ReactNode }) {
  const now = useClock();
  const track = useCallback(
    (event: AnalyticsEvent) => {
      try {
        sink.send({ ...event, at: now().toISOString() });
      } catch {
        // Analytics must never break the shop.
      }
    },
    [sink, now],
  );
  const value = useMemo(() => ({ track }), [track]);
  return <AnalyticsContext.Provider value={value}>{children}</AnalyticsContext.Provider>;
}

export function useAnalytics(): AnalyticsValue {
  const value = useContext(AnalyticsContext);
  if (!value) throw new Error('useAnalytics must be used inside <AnalyticsProvider>');
  return value;
}
