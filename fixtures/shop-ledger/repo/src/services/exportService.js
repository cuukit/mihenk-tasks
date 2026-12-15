import { ordersToCsv } from '../exports/ordersCsv.js';
import { byCreatedAtThenId } from './sorting.js';

export function createExportService({ repos }) {
  return {
    // Oldest first, the order finance books them in.
    ordersCsv() {
      const orders = repos.orders.list().sort(byCreatedAtThenId);
      return ordersToCsv(orders);
    },
  };
}
