import { ConflictError } from '../http/errors.js';

// The statuses an order may move to from each status. Every status change
// goes through assertTransition, so this table is the whole lifecycle.
export const TRANSITIONS = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const ORDER_STATUSES = Object.keys(TRANSITIONS);

export function canTransition(from, to) {
  return (TRANSITIONS[from] ?? []).includes(to);
}

export function assertTransition(order, to) {
  if (!canTransition(order.status, to)) {
    throw new ConflictError('INVALID_TRANSITION', `Order ${order.id} is ${order.status} and cannot become ${to}`, [
      { field: 'status', message: `${order.status} -> ${to} is not allowed` },
    ]);
  }
}
