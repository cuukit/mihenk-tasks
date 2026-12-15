import { decimal } from '../util/money.js';

// The finance export: one row per order. Amounts are plain decimals so
// spreadsheets read them as numbers. Finance's import maps columns by their
// header, so a column may be added anywhere but never renamed.
export const COLUMNS = [
  { header: 'order_id', value: (order) => order.id },
  { header: 'created_at', value: (order) => order.createdAt },
  { header: 'status', value: (order) => order.status },
  { header: 'customer_email', value: (order) => order.customerEmail },
  { header: 'items', value: (order) => order.items.reduce((sum, item) => sum + item.quantity, 0) },
  { header: 'subtotal', value: (order) => decimal(order.subtotalCents) },
  { header: 'total', value: (order) => decimal(order.totalCents) },
];

export function csvField(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(rows) {
  return `${rows.map((row) => row.map(csvField).join(',')).join('\r\n')}\r\n`;
}

export function ordersToCsv(orders) {
  const header = COLUMNS.map((column) => column.header);
  const rows = orders.map((order) => COLUMNS.map((column) => column.value(order)));
  return toCsv([header, ...rows]);
}
