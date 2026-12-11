import { ConflictError, NotFoundError } from '../http/errors.js';
import { paginate } from '../util/pagination.js';
import { slugify } from '../util/strings.js';
import { categorySchema } from '../validation/categorySchema.js';
import { validate } from '../validation/schema.js';
import { byNameThenId } from './sorting.js';

export function createCategoryService({ repos, clock }) {
  return {
    list(pagination) {
      const categories = repos.categories.list().sort(byNameThenId);
      return paginate(categories, pagination);
    },

    get(id) {
      const category = repos.categories.get(id);
      if (!category) throw new NotFoundError(`Category ${id} not found`);
      return category;
    },

    create(input) {
      const data = validate(categorySchema, input);
      const slug = slugify(data.name);
      if (repos.categories.findBySlug(slug)) {
        throw new ConflictError('CATEGORY_EXISTS', `A category with slug "${slug}" already exists`);
      }
      return repos.categories.insert({
        id: repos.categories.newId(),
        name: data.name,
        slug,
        createdAt: clock.now().toISOString(),
      });
    },
  };
}
