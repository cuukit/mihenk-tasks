import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ValidationError } from '../../src/http/errors.js';
import { arrayOf, integer, optional, string, validate, validatePatch } from '../../src/validation/schema.js';

const schema = {
  name: string({ max: 5 }),
  age: optional(integer({ min: 0 })),
};

function fieldsOf(fn) {
  try {
    fn();
  } catch (err) {
    assert.ok(err instanceof ValidationError);
    return err.details.map((d) => d.field);
  }
  assert.fail('expected a ValidationError');
}

test('validate returns only known fields', () => {
  assert.deepEqual(validate(schema, { name: 'Ada', age: 3 }), { name: 'Ada', age: 3 });
  assert.deepEqual(validate(schema, { name: 'Ada' }), { name: 'Ada' });
});

test('validate reports missing, wrong and unknown fields', () => {
  assert.deepEqual(fieldsOf(() => validate(schema, { age: -1, extra: true })), ['extra', 'name', 'age']);
  assert.deepEqual(fieldsOf(() => validate(schema, { name: 'Too long' })), ['name']);
});

test('validate rejects non-objects', () => {
  assert.throws(() => validate(schema, null), ValidationError);
  assert.throws(() => validate(schema, [1]), ValidationError);
});

test('arrayOf validates each item with an indexed field name', () => {
  const lines = { items: arrayOf({ qty: integer({ min: 1 }) }, { min: 1 }) };
  assert.deepEqual(fieldsOf(() => validate(lines, { items: [{ qty: 1 }, { qty: 0 }] })), ['items[1].qty']);
  assert.deepEqual(fieldsOf(() => validate(lines, { items: [] })), ['items']);
});

test('validatePatch needs at least one field', () => {
  assert.deepEqual(validatePatch(schema, { age: 4 }), { age: 4 });
  assert.throws(() => validatePatch(schema, {}), ValidationError);
});
