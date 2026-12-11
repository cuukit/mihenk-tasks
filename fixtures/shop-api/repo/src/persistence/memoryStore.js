import { createIdGenerator } from '../util/ids.js';

// The only storage backend today. Records are cloned on the way in and out so
// callers can never mutate stored state by accident. Repositories are the only
// modules that talk to the store.
export function createMemoryStore() {
  const collections = new Map();
  const nextId = createIdGenerator();

  function collection(name) {
    if (!collections.has(name)) collections.set(name, new Map());
    return collections.get(name);
  }

  return {
    nextId,
    get(name, key) {
      const record = collection(name).get(key);
      return record === undefined ? undefined : structuredClone(record);
    },
    put(name, key, record) {
      collection(name).set(key, structuredClone(record));
      return structuredClone(record);
    },
    delete(name, key) {
      return collection(name).delete(key);
    },
    values(name) {
      return [...collection(name).values()].map((record) => structuredClone(record));
    },
    count(name) {
      return collection(name).size;
    },
  };
}
