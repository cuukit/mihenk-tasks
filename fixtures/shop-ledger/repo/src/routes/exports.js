import { ADMIN_ONLY } from './roles.js';

export function registerExportRoutes(router, { services }) {
  router.get('/exports/orders.csv', { roles: ADMIN_ONLY }, () => ({
    text: services.exports.ordersCsv(),
    contentType: 'text/csv',
  }));
}
