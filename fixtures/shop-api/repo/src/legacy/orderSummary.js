// GET /v1/orders/:id/summary: the order as the first back office displays
// it, every amount already formatted. Its screens are still in use and parse
// these strings, so the format below must not change.
//
//   { "order": "ord_000001", "customer": "Ada Byron", "status": "paid",
//     "lines": ["2 x Ethiopia Guji 250g @ USD 14.50 = USD 29.00"],
//     "subtotal": "USD 29.00", "discount": "USD 0.00", ... }
import { NotFoundError } from '../http/errors.js';

function groupThousands(digits) {
  var out = '';
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ',';
    out += digits[i];
  }
  return out;
}

function money(cents) {
  var sign = cents < 0 ? '-' : '';
  var abs = Math.abs(cents);
  var units = groupThousands(String(Math.floor(abs / 100)));
  var rest = String(abs % 100);
  if (rest.length < 2) rest = '0' + rest;
  return 'USD ' + sign + units + '.' + rest;
}

export function orderSummary(repos, orderId) {
  var order = repos.orders.get(orderId);
  if (!order) throw new NotFoundError('Order ' + orderId + ' not found');
  var customer = repos.customers.get(order.customerId);
  var refunds = repos.refunds.listByOrder(order.id);
  var refunded = 0;
  for (var i = 0; i < refunds.length; i++) refunded += refunds[i].amountCents;

  var lines = [];
  for (var j = 0; j < order.items.length; j++) {
    var item = order.items[j];
    lines.push(item.quantity + ' x ' + item.name + ' @ ' + money(item.unitPriceCents) + ' = ' + money(item.lineTotalCents));
  }
  return {
    order: order.id,
    customer: customer ? customer.name : null,
    status: order.status,
    placedAt: order.createdAt,
    lines: lines,
    subtotal: money(order.subtotalCents),
    discount: money(-order.discountCents),
    shipping: money(order.shippingCents),
    tax: money(order.taxCents),
    total: money(order.totalCents),
    refunded: refunds.length ? money(-refunded) : null,
  };
}
