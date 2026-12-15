// Ids are a prefix and a zero-padded sequence number: readable in logs and
// sortable as strings within one prefix.
export function createIdGenerator() {
  const counters = new Map();
  return function nextId(prefix) {
    const n = (counters.get(prefix) ?? 0) + 1;
    counters.set(prefix, n);
    return `${prefix}_${String(n).padStart(6, '0')}`;
  };
}
