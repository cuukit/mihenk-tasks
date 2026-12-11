import { ConflictError, NotFoundError } from '../http/errors.js';
import { paginate } from '../util/pagination.js';
import { customerSchema } from '../validation/customerSchema.js';
import { validate, validatePatch } from '../validation/schema.js';
import { byCreatedAtThenId } from './sorting.js';

export function createCustomerService({ repos, clock }) {
  const get = (id) => {
    const customer = repos.customers.get(id);
    if (!customer) throw new NotFoundError(`Customer ${id} not found`);
    return customer;
  };

  const emailInUse = (email) =>
    new ConflictError('EMAIL_IN_USE', `Another customer already uses ${email}`, [
      { field: 'email', message: 'is already in use' },
    ]);

  return {
    get,

    list(filters, pagination) {
      let customers = repos.customers.list();
      if (filters.email !== undefined) {
        customers = customers.filter((c) => c.email === filters.email);
      }
      customers.sort(byCreatedAtThenId);
      return paginate(customers, pagination);
    },

    create(input) {
      const data = validate(customerSchema, input);
      if (repos.customers.findByEmail(data.email)) throw emailInUse(data.email);
      const now = clock.now().toISOString();
      return repos.customers.insert({
        id: repos.customers.newId(),
        name: data.name,
        email: data.email,
        createdAt: now,
        updatedAt: now,
      });
    },

    update(id, input) {
      get(id);
      const changes = validatePatch(customerSchema, input);
      if (changes.email !== undefined) {
        const taken = repos.customers.list().find((c) => c.email === changes.email && c.id !== id);
        if (taken) throw emailInUse(changes.email);
      }
      return repos.customers.update(id, { ...changes, updatedAt: clock.now().toISOString() });
    },
  };
}
