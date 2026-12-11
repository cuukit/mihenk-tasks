// How time is billed to the departments that raise tickets. See "Billing" in CONTRIBUTING.md.

export const BILLING_INCREMENT_MINUTES = 15;

/** Each time entry is billed on its own, rounded up to the next increment. */
export function billableMinutes(entries: ReadonlyArray<{ minutes: number }>): number {
  let total = 0;
  for (const entry of entries) {
    total += Math.ceil(entry.minutes / BILLING_INCREMENT_MINUTES) * BILLING_INCREMENT_MINUTES;
  }
  return total;
}

/** Hours with two decimals, the way invoices show them: 90 → "1.50". */
export function formatHours(minutes: number): string {
  return (minutes / 60).toFixed(2);
}
