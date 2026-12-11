import { parsePagination } from '../util/pagination.js';
import { ADMIN_ONLY } from './roles.js';

export function registerAuditRoutes(router, { services, config }) {
  router.get('/audit', { roles: ADMIN_ONLY }, ({ query }) => {
    const pagination = parsePagination(query, config.pagination);
    return { body: services.audit.list({ type: query.type, subjectId: query.subjectId }, pagination) };
  });
}
