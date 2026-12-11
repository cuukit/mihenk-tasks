// The accountant's order export. One row per order placed within the range;
// amounts are plain decimals so spreadsheets read them as numbers.

export const ORDER_COLUMNS = [
  'order_id',
  'placed_at',
  'store_day',
  'customer_id',
  'status',
  'items',
  'subtotal',
  'discount',
  'shipping',
  'tax',
  'total',
  'refunded',
];

function decimal(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function csvField(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(rows) {
  return `${rows.map((row) => row.map(csvField).join(',')).join('\r\n')}\r\n`;
}

// `refundedCents` is the total refunded on the order (0 if none).
export function orderRow(order, { storeDay, refundedCents }) {
  return [
    order.id,
    order.createdAt,
    storeDay,
    order.customerId,
    order.status,
    order.items.reduce((sum, item) => sum + item.quantity, 0),
    decimal(order.subtotalCents),
    decimal(order.discountCents),
    decimal(order.shippingCents),
    decimal(order.taxCents),
    decimal(order.totalCents),
    refundedCents > 0 ? decimal(-refundedCents) : '',
  ];
}
