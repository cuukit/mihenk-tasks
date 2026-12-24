// Time spent is typed the way people say it ("1h 30m") and stored as whole minutes.

const PART = /^(\d+)\s*(h|m)$/;

/** Minutes in "1h 30m", "45m", "2h" or "90"; undefined when it cannot be read. */
export function parseDuration(text: string): number | undefined {
  const trimmed = text.trim().toLowerCase();
  if (trimmed === '') return undefined;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  let minutes = 0;
  let lastUnit = '';
  for (const piece of trimmed.split(/\s+(?=\d)/)) {
    const match = PART.exec(piece);
    if (!match) return undefined;
    const [, amount, unit] = match;
    if (unit === lastUnit || (lastUnit === 'm' && unit === 'h')) return undefined;
    minutes += unit === 'h' ? Number(amount) * 60 : Number(amount);
    lastUnit = unit;
  }
  return minutes;
}
