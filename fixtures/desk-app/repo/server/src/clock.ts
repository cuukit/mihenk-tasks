export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};

export interface ManualClock extends Clock {
  set(iso: string): void;
  advance(ms: number): void;
}

/** A clock that only moves when told to; for tests and reproducible seeds. */
export function manualClock(start: string): ManualClock {
  let current = Date.parse(start);
  return {
    now: () => new Date(current),
    set(iso) {
      current = Date.parse(iso);
    },
    advance(ms) {
      current += ms;
    },
  };
}
