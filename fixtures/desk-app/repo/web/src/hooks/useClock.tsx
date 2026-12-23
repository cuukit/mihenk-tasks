import { createContext, useContext } from 'react';

export type Now = () => Date;

const ClockContext = createContext<Now>(() => new Date());

export const ClockProvider = ClockContext.Provider;

/** The current time, from the clock the app was given (tests pass the server's). */
export function useNow(): Date {
  return useContext(ClockContext)();
}
