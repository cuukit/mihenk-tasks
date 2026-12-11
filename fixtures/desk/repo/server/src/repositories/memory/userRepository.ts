import type { User } from '../../../../shared/types.ts';
import type { UserRepository } from '../types.ts';
import type { MemoryDb } from './db.ts';

export function createUserRepository(db: MemoryDb): UserRepository {
  return {
    list() {
      return [...db.users.values()]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((user) => ({ ...user }));
    },

    findById(id) {
      const user = db.users.get(id);
      return user ? { ...user } : undefined;
    },

    update(user) {
      if (!db.users.has(user.id)) throw new Error(`User ${user.id} does not exist`);
      db.users.set(user.id, { ...user });
      return { ...user };
    },
  };
}

export function addUser(db: MemoryDb, user: User): void {
  db.users.set(user.id, { ...user });
}
