import { ValidationError } from '../http/errors.js';
import { ORDER_COLUMNS, orderRow, toCsv } from '../exports/ordersCsv.js';
import { daysBetween, nextDay, parseDayRange } from '../util/storeCalendar.js';
import { compareStrings } from '../util/strings.js';
import { byCreatedAtThenId } from './sorting.js';

// Back-office figures. Days are store days (config.storeTimeZone), the days
// the shop and its customers see on receipts.
const DAY_MS = 24 * 60 * 60 * 1000;

export function createReportService({ repos, clock, calendar, catalog }) {
  const counted = (order) => order.status !== 'cancelled';

  // The dashboard polls the tile every few seconds, so the current store day
  // is kept and moved on when it ends instead of being worked out per poll.
  let tile = null;
  function currentTile(now) {
    if (!tile || now < tile.start) tile = { day: calendar.dayOf(now), ...calendar.span(calendar.dayOf(now)) };
    while (now >= tile.end) {
      tile = { day: nextDay(tile.day), start: tile.end, end: new Date(tile.end.getTime() + DAY_MS) };
    }
    return tile;
  }

  function refundedCentsByOrder() {
    const totals = new Map();
    for (const refund of repos.refunds.list()) {
      totals.set(refund.orderId, (totals.get(refund.orderId) ?? 0) + refund.amountCents);
    }
    return totals;
  }

  return {
    // The dashboard tile: orders placed so far today.
    today() {
      const { day, start, end } = currentTile(clock.now());
      const orders = repos.orders.list().filter((o) => {
        const at = new Date(o.createdAt);
        return counted(o) && at >= start && at < end;
      });
      return {
        day,
        orders: orders.length,
        totalCents: orders.reduce((sum, o) => sum + o.totalCents, 0),
      };
    },

    dailySales(query) {
      const { from, to } = parseDayRange(query, calendar.today());
      const days = new Map(
        daysBetween(from, to).map((day) => [day, { day, orders: 0, totalCents: 0, refundedCents: 0 }]),
      );
      for (const order of repos.orders.list()) {
        const entry = days.get(calendar.dayOf(order.createdAt));
        if (!entry || !counted(order)) continue;
        entry.orders += 1;
        entry.totalCents += order.totalCents;
      }
      for (const refund of repos.refunds.list()) {
        const entry = days.get(calendar.dayOf(refund.createdAt));
        if (entry) entry.refundedCents += refund.amountCents;
      }
      return { from, to, days: [...days.values()] };
    },

    // Active products whose available stock is at or below the threshold,
    // fewest first.
    lowStock(query) {
      const threshold = query.threshold === undefined ? 5 : Number(query.threshold);
      if (!Number.isInteger(threshold) || threshold < 0) {
        throw new ValidationError('Invalid threshold', [{ field: 'threshold', message: 'must be a whole number, 0 or more' }]);
      }
      const items = catalog
        .activeProducts()
        .map((p) => {
          const stock = repos.stock.getOrEmpty(p.id);
          return { productId: p.id, sku: p.sku, name: p.name, available: stock.onHand - stock.reserved };
        })
        .filter((row) => row.available <= threshold)
        .sort((a, b) => a.available - b.available || compareStrings(a.name, b.name));
      return { threshold, items };
    },

    ordersCsv(query) {
      const { from, to } = parseDayRange(query, calendar.today());
      const refunded = refundedCentsByOrder();
      const orders = repos.orders
        .list()
        .filter((o) => calendar.within(o.createdAt, from, to))
        .sort(byCreatedAtThenId);
      const rows = orders.map((o) =>
        orderRow(o, { storeDay: calendar.dayOf(o.createdAt), refundedCents: refunded.get(o.id) ?? 0 }),
      );
      return toCsv([ORDER_COLUMNS, ...rows]);
    },
  };
}
