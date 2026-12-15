import { ValidationError } from '../http/errors.js';

// A schema is an object of rules. A rule takes (value, field) and returns
// either { value } or { errors: [{ field, message }] }. Unknown fields are
// rejected so that typos in client payloads surface instead of being ignored.

const ok = (value) => ({ value });
const fail = (field, message) => ({ errors: [{ field, message }] });

export function validate(schema, input, path = '') {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('Body must be a JSON object', [
      { field: path || 'body', message: 'must be an object' },
    ]);
  }
  const result = check(schema, input, path);
  if (result.errors) throw new ValidationError('Validation failed', result.errors);
  return result.value;
}

function check(schema, input, path) {
  const errors = [];
  const out = {};
  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(schema, key)) errors.push({ field: join(path, key), message: 'is not allowed' });
  }
  for (const [key, rule] of Object.entries(schema)) {
    const r = rule(input[key], join(path, key));
    if (r.errors) errors.push(...r.errors);
    else if (r.value !== undefined) out[key] = r.value;
  }
  return errors.length > 0 ? { errors } : { value: out };
}

// Every field becomes optional, but at least one must be present.
export function validatePatch(schema, input) {
  const relaxed = Object.fromEntries(Object.entries(schema).map(([k, rule]) => [k, optional(rule)]));
  const value = validate(relaxed, input);
  if (Object.keys(value).length === 0) {
    throw new ValidationError('Nothing to update', [{ field: 'body', message: 'must contain at least one field' }]);
  }
  return value;
}

function join(path, key) {
  return path ? `${path}.${key}` : key;
}

export function optional(rule) {
  return (value, field) => (value === undefined ? ok(undefined) : rule(value, field));
}

export function string({ min = 1, max = 1000, pattern, message } = {}) {
  return (value, field) => {
    if (value === undefined) return fail(field, 'is required');
    if (typeof value !== 'string') return fail(field, 'must be a string');
    if (value.length < min) return fail(field, `must be at least ${min} characters`);
    if (value.length > max) return fail(field, `must be at most ${max} characters`);
    if (pattern && !pattern.test(value)) return fail(field, message ?? 'has an invalid format');
    return ok(value);
  };
}

export function integer({ min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER } = {}) {
  return (value, field) => {
    if (value === undefined) return fail(field, 'is required');
    if (!Number.isInteger(value)) return fail(field, 'must be an integer');
    if (value < min) return fail(field, `must be at least ${min}`);
    if (value > max) return fail(field, `must be at most ${max}`);
    return ok(value);
  };
}

export function boolean() {
  return (value, field) => {
    if (value === undefined) return fail(field, 'is required');
    if (typeof value !== 'boolean') return fail(field, 'must be a boolean');
    return ok(value);
  };
}

export function oneOf(choices) {
  return (value, field) => {
    if (value === undefined) return fail(field, 'is required');
    if (!choices.includes(value)) return fail(field, `must be one of: ${choices.join(', ')}`);
    return ok(value);
  };
}

export function isoDateTime() {
  return (value, field) => {
    if (value === undefined) return fail(field, 'is required');
    if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
      return fail(field, 'must be an ISO 8601 date-time');
    }
    return ok(new Date(value).toISOString());
  };
}

export function nullable(rule) {
  return (value, field) => (value === null ? ok(null) : rule(value, field));
}

export function arrayOf(itemSchema, { min = 0, max = 1000 } = {}) {
  return (value, field) => {
    if (value === undefined) return fail(field, 'is required');
    if (!Array.isArray(value)) return fail(field, 'must be an array');
    if (value.length < min) return fail(field, `must have at least ${min} item(s)`);
    if (value.length > max) return fail(field, `must have at most ${max} items`);
    const errors = [];
    const out = [];
    value.forEach((item, i) => {
      const itemField = `${field}[${i}]`;
      if (item === null || typeof item !== 'object' || Array.isArray(item)) {
        errors.push({ field: itemField, message: 'must be an object' });
        return;
      }
      const r = check(itemSchema, item, itemField);
      if (r.errors) errors.push(...r.errors);
      else out.push(r.value);
    });
    return errors.length > 0 ? { errors } : ok(out);
  };
}
