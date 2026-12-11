export const COUPONS = [
  { code: 'WELCOME10', type: 'percent', value: 10, maxRedemptions: 1000 },
  { code: 'SAVE5', type: 'fixed', value: 500, minSubtotalCents: 2500 },
  { code: 'GEAR15', type: 'percent', value: 15, minSubtotalCents: 5000, expiresAt: '2030-12-31T23:59:59.000Z' },
  { code: 'SUMMER24', type: 'percent', value: 20, expiresAt: '2024-09-01T00:00:00.000Z' },
];
