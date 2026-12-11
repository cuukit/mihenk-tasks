import { describe, expect, it } from 'vitest';
import { makeOrder } from '../../test/factories';
import { ordersToCsv } from './ordersCsv';

describe('ordersToCsv', () => {
  it('writes one row per order under a fixed header', () => {
    const csv = ordersToCsv([
      makeOrder({
        number: '100500',
        placedAt: '2026-03-05T14:30:00.000Z',
        customer: { fullName: 'Lovelace, Ada', email: 'ada@example.com', address: '1 Row', city: 'London', postalCode: 'N1 9GU', country: 'GB' },
        lines: [{ productId: 'p-1', name: 'Mug', quantity: 2, unitPrice: 1800 }],
        subtotal: 3600,
        shipping: 499,
        total: 4099,
      }),
    ]);

    expect(csv.split('\n')).toEqual([
      'order,placed,customer,email,country,items,subtotal,discount,shipping,total,status,return_by',
      '100500,2026-03-05,"Lovelace, Ada",ada@example.com,GB,2,36.00,0.00,4.99,40.99,placed,2026-04-04',
    ]);
  });

  it('leaves the return date empty for a cancelled order', () => {
    const csv = ordersToCsv([makeOrder({ status: 'cancelled' })]);
    expect(csv.split('\n')[1].endsWith(',cancelled,')).toBe(true);
  });
});
