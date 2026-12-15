// A first, crude fraud signal for the back office: 0 (fine) to 100 (look at
// it before shipping). Internal only; customers must never see it.
const THROWAWAY_DOMAINS = new Set(['mailinator.com', 'tempmail.dev', 'trashmail.io']);

export function riskScoreFor({ customerEmail, items, totalCents }) {
  let score = 0;
  const domain = customerEmail.split('@')[1]?.toLowerCase();
  if (THROWAWAY_DOMAINS.has(domain)) score += 40;
  if (totalCents > 50_000) score += 30;
  if (items.some((item) => item.quantity >= 10)) score += 20;
  return Math.min(score, 100);
}
