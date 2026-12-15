// Services never call `new Date()` directly: they ask the clock, so tests can
// pin time.

export const systemClock = {
  now: () => new Date(),
};

export function fixedClock(isoOrDate) {
  let current = new Date(isoOrDate);
  return {
    now: () => new Date(current),
    set(next) {
      current = new Date(next);
    },
    advance(ms) {
      current = new Date(current.getTime() + ms);
    },
  };
}
