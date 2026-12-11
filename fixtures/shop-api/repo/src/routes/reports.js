import { ADMIN_ONLY } from './roles.js';

export function registerReportRoutes(router, { services }) {
  router.get('/reports/today', { roles: ADMIN_ONLY }, () => ({
    body: services.reports.today(),
  }));

  router.get('/reports/daily-sales', { roles: ADMIN_ONLY }, ({ query }) => ({
    body: services.reports.dailySales(query),
  }));

  router.get('/reports/low-stock', { roles: ADMIN_ONLY }, ({ query }) => ({
    body: services.reports.lowStock(query),
  }));

  router.get('/exports/orders.csv', { roles: ADMIN_ONLY }, ({ query }) => ({
    text: services.reports.ordersCsv(query),
    contentType: 'text/csv',
  }));
}
