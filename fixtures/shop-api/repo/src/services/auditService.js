import { EVENTS } from '../events/bus.js';
import { ValidationError } from '../http/errors.js';
import { paginate } from '../util/pagination.js';
import { newestFirst } from './sorting.js';

// What each event records: the subject and the fields worth keeping.
const RECORDERS = {
  [EVENTS.productCreated]: ({ product }) => ({ subjectId: product.id, data: { name: product.name, priceCents: product.priceCents } }),
  [EVENTS.productUpdated]: ({ product }) => ({
    subjectId: product.id,
    data: { name: product.name, priceCents: product.priceCents, categoryId: product.categoryId, active: product.active },
  }),
  [EVENTS.productArchived]: ({ product }) => ({ subjectId: product.id, data: {} }),
  [EVENTS.orderPlaced]: ({ order }) => ({ subjectId: order.id, data: { totalCents: order.totalCents } }),
  [EVENTS.orderPaid]: ({ order }) => ({ subjectId: order.id, data: {} }),
  [EVENTS.orderCancelled]: ({ order }) => ({ subjectId: order.id, data: {} }),
  [EVENTS.orderRefunded]: ({ order, refund }) => ({ subjectId: order.id, data: { refundId: refund.id, amountCents: refund.amountCents } }),
};

export const AUDIT_TYPES = Object.keys(RECORDERS);

// The back office's change history, fed by domain events.
export function createAuditService({ repos, clock, events }) {
  for (const [type, record] of Object.entries(RECORDERS)) {
    events.subscribe(type, (payload) => {
      repos.audit.insert({ id: repos.audit.newId(), type, ...record(payload), at: clock.now().toISOString() });
    });
  }

  return {
    list({ type, subjectId } = {}, pagination) {
      if (type !== undefined && !AUDIT_TYPES.includes(type)) {
        throw new ValidationError('Invalid filter', [{ field: 'type', message: `must be one of: ${AUDIT_TYPES.join(', ')}` }]);
      }
      let entries = repos.audit.list();
      if (type !== undefined) entries = entries.filter((e) => e.type === type);
      if (subjectId !== undefined) entries = entries.filter((e) => e.subjectId === subjectId);
      // Entries share timestamps within a request; ids keep them in order.
      entries.sort((a, b) => newestFirst({ createdAt: a.at, id: a.id }, { createdAt: b.at, id: b.id }));
      return paginate(entries, pagination);
    },
  };
}
