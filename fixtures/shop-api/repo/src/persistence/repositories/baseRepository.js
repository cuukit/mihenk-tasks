// Shared CRUD over one store collection. Records are keyed by `keyField`.
export function createBaseRepository(store, collectionName, { keyField = 'id', idPrefix } = {}) {
  return {
    newId() {
      return store.nextId(idPrefix);
    },
    get(key) {
      return store.get(collectionName, key);
    },
    list() {
      return store.values(collectionName);
    },
    insert(record) {
      return store.put(collectionName, record[keyField], record);
    },
    update(key, changes) {
      const current = store.get(collectionName, key);
      if (current === undefined) return undefined;
      return store.put(collectionName, key, { ...current, ...changes });
    },
    remove(key) {
      return store.delete(collectionName, key);
    },
    count() {
      return store.count(collectionName);
    },
  };
}
