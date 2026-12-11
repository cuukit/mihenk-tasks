const LABEL = /^[a-z0-9-]{1,24}$/;

/** Trims labels and drops repeats, keeping the first spelling's position. */
export function normalizeLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of labels) {
    const label = raw.trim();
    if (label === '') continue;
    if (!LABEL.test(label)) throw new Error(`Invalid label: ${label}`);
    if (seen.has(label)) continue;
    seen.add(label);
    result.push(label);
  }
  return result;
}
