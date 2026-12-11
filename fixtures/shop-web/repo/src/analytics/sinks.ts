import type { AnalyticsEvent } from './events';

export interface AnalyticsSink {
  send(event: AnalyticsEvent & { at: string }): void;
}

/** Collects events in memory; the test suite reads them back. */
export function createMemorySink(): AnalyticsSink & { events: Array<AnalyticsEvent & { at: string }> } {
  const events: Array<AnalyticsEvent & { at: string }> = [];
  return {
    events,
    send(event) {
      events.push(event);
    },
  };
}

/** Posts events to the collector with sendBeacon, so a page change does not drop them. */
export function createBeaconSink(url: string): AnalyticsSink {
  return {
    send(event) {
      const body = JSON.stringify(event);
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        navigator.sendBeacon(url, body);
      }
    },
  };
}

/** Used when no collector is configured (local development). */
export const noopSink: AnalyticsSink = { send() {} };
