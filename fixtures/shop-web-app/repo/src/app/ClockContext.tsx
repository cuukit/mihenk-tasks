import { createContext, useContext, type ReactNode } from 'react';

type Clock = () => Date;

const ClockContext = createContext<Clock>(() => new Date());

/**
 * The app's idea of "now". Anything that depends on the time of day (dispatch
 * estimates, return windows) reads it from here so tests can pin it.
 */
export function ClockProvider({ now, children }: { now: Clock; children: ReactNode }) {
  return <ClockContext.Provider value={now}>{children}</ClockContext.Provider>;
}

export function useClock(): Clock {
  return useContext(ClockContext);
}
