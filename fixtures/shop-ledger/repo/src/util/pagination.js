import { ValidationError } from '../http/errors.js';

export function parsePagination(query, { defaultLimit, maxLimit }) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? defaultLimit : Number(query.limit);
  const details = [];
  if (!Number.isInteger(page) || page < 1) {
    details.push({ field: 'page', message: 'must be a positive integer' });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
    details.push({ field: 'limit', message: `must be an integer between 1 and ${maxLimit}` });
  }
  if (details.length > 0) {
    throw new ValidationError('Invalid pagination parameters', details);
  }
  return { page, limit };
}

// `items` must already be filtered and sorted.
export function paginate(items, { page, limit }) {
  const offset = (page - 1) * limit;
  const pageItems = items.slice(offset, offset + limit);
  return {
    items: pageItems,
    page,
    limit,
    total: items.length,
    hasMore: pageItems.length === limit,
  };
}
