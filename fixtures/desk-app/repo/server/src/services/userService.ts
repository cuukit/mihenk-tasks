import type { User } from '../../../shared/types.ts';
import { validateUserPatch } from '../../../shared/validation.ts';
import { NotFoundError, ValidationError } from '../errors.ts';
import type { Repositories } from '../repositories/types.ts';

export interface UserService {
  list(): User[];
  update(id: string, raw: unknown): User;
}

/**
 * People are deactivated when they leave, never removed: their name stays on the tickets,
 * comments and time they own. See "The team" in CONTRIBUTING.md.
 */
export function createUserService(repos: Repositories): UserService {
  return {
    list() {
      return repos.users.list();
    },

    update(id, raw) {
      const result = validateUserPatch(raw);
      if (!result.ok) throw new ValidationError(result.errors);
      const user = repos.users.findById(id);
      if (!user) throw new NotFoundError(`User ${id} was not found.`);
      if (result.value.active === undefined) return user;
      return repos.users.update({ ...user, active: result.value.active });
    },
  };
}
