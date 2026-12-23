import type { Order } from '../../api/types';
import { toCsv } from '../../utils/csv';
import { centsToInput } from '../../utils/money';
import { returnByDate } from '../orders/returns';

export const ORDER_CSV_HEADER = [
  'order',
  'placed',
  'customer',
  'email',
  'country',
  'items',
  'subtotal',
  'discount',
  'shipping',
  'total',
  'status',
  'return_by',
];

/** The finance team's export: amounts in dollars with two decimals, dates as YYYY-MM-DD (UTC). */
export function ordersToCsv(orders: Order[]): string {
  return toCsv([
    ORDER_CSV_HEADER,
    ...orders.map((order) => [
      order.number,
      order.placedAt.slice(0, 10),
      order.customer.fullName,
      order.customer.email,
      order.customer.country,
      order.lines.reduce((n, line) => n + line.quantity, 0),
      centsToInput(order.subtotal),
      centsToInput(order.discount),
      centsToInput(order.shipping),
      centsToInput(order.total),
      order.status,
      order.status === 'cancelled' ? '' : returnByDate(order.placedAt).slice(0, 10),
    ]),
  ]);
}
