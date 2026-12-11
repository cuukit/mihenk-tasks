import assert from 'node:assert/strict';
import { test } from 'node:test';
import { csvField, orderRow, toCsv } from '../../src/exports/ordersCsv.js';

test('csvField quotes only what needs quoting', () => {
  assert.equal(csvField('plain'), 'plain');
  assert.equal(csvField('a,b'), '"a,b"');
  assert.equal(csvField('say "hi"'), '"say ""hi"""');
  assert.equal(csvField(null), '');
  assert.equal(csvField(0), '0');
});

test('toCsv joins rows with CRLF and ends with one', () => {
  assert.equal(
    toCsv([
      ['a', 'b'],
      ['1', '2'],
    ]),
    'a,b\r\n1,2\r\n',
  );
});

test('orderRow writes amounts as plain decimals', () => {
  const order = {
    id: 'ord_000001',
    createdAt: '2026-03-01T10:00:00.000Z',
    customerId: 'cus_000001',
    status: 'paid',
    items: [{ quantity: 2 }, { quantity: 1 }],
    subtotalCents: 3550,
    discountCents: 5,
    shippingCents: 0,
    taxCents: 284,
    totalCents: 3829,
  };
  assert.deepEqual(orderRow(order, { storeDay: '2026-03-01', refundedCents: 0 }), [
    'ord_000001',
    '2026-03-01T10:00:00.000Z',
    '2026-03-01',
    'cus_000001',
    'paid',
    3,
    '35.50',
    '0.05',
    '0.00',
    '2.84',
    '38.29',
    '',
  ]);
});
