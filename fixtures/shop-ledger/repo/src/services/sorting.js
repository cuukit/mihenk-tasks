import { compareStrings } from '../util/strings.js';

export function byNameThenId(a, b) {
  return compareStrings(a.name, b.name) || compareStrings(a.id, b.id);
}

export function byCreatedAtThenId(a, b) {
  return compareStrings(a.createdAt, b.createdAt) || compareStrings(a.id, b.id);
}

export function newestFirst(a, b) {
  return byCreatedAtThenId(b, a);
}
