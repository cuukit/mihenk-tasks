import { formatCents } from '../pricing/money.js';

const WIDTH = 44;

function row(label, amount) {
  const gap = Math.max(1, WIDTH - label.length - amount.length);
  return `${label}${' '.repeat(gap)}${amount}`;
}

function placedAt(iso, timeZone) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

// The plain-text receipt mailed after checkout and shown on the order page.
// Dates are in the shop's time zone, the one the customer shopped in.
export function renderReceipt(order, { timeZone }) {
  const lines = [
    `Order ${order.id}`,
    `Placed ${placedAt(order.createdAt, timeZone)}`,
    '',
  ];
  for (const item of order.items) {
    lines.push(row(`${item.quantity} x ${item.name}`, formatCents(item.lineTotalCents)));
  }
  lines.push('');
  lines.push(row('Subtotal', formatCents(order.subtotalCents)));
  if (order.discountCents > 0) {
    lines.push(row(`Discount (${order.couponCode})`, formatCents(order.discountCents)));
  }
  lines.push(row('Shipping', order.shippingCents === 0 ? 'free' : formatCents(order.shippingCents)));
  lines.push(row('Tax', formatCents(order.taxCents)));
  lines.push(row('Total', formatCents(order.totalCents)));
  return `${lines.join('\n')}\n`;
}
