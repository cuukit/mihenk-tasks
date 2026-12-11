import { EVENTS } from '../events/bus.js';
import { ConflictError, NotFoundError, UnprocessableError } from '../http/errors.js';
import { paginate } from '../util/pagination.js';
import { slugify } from '../util/strings.js';
import { productPatchSchema, productSchema } from '../validation/productSchema.js';
import { validate, validatePatch } from '../validation/schema.js';
import { byNameThenId } from './sorting.js';

export function createProductService({ repos, clock, catalog, events }) {
  function get(id) {
    const product = repos.products.get(id);
    if (!product) throw new NotFoundError(`Product ${id} not found`);
    return product;
  }

  function assertCategory(categoryId) {
    if (!repos.categories.get(categoryId)) {
      throw new UnprocessableError('UNKNOWN_CATEGORY', `Category ${categoryId} does not exist`, [
        { field: 'categoryId', message: 'does not exist' },
      ]);
    }
  }

  // Slugs are part of storefront URLs, so they are assigned once and never
  // change, even when the product is renamed.
  function uniqueSlug(name) {
    const base = slugify(name) || 'product';
    let slug = base;
    for (let n = 2; repos.products.findBySlug(slug); n += 1) slug = `${base}-${n}`;
    return slug;
  }

  return {
    get,

    getBySlug(slug) {
      const product = repos.products.findBySlug(slug);
      if (!product) throw new NotFoundError(`No product at ${slug}`);
      return product;
    },

    list({ category, q } = {}, pagination) {
      let products = catalog.activeProducts();
      if (category !== undefined) {
        const cat = repos.categories.findBySlug(category);
        products = cat ? catalog.activeProducts(cat.id) : [];
      }
      if (q !== undefined && q.trim() !== '') {
        const needle = q.trim().toLowerCase();
        products = products.filter((p) => p.name.toLowerCase().includes(needle));
      }
      products.sort(byNameThenId);
      return paginate(products, pagination);
    },

    create(input) {
      const data = validate(productSchema, input);
      assertCategory(data.categoryId);
      if (repos.products.findBySku(data.sku)) {
        throw new ConflictError('SKU_IN_USE', `SKU ${data.sku} is already used by another product`);
      }
      const now = clock.now().toISOString();
      const product = repos.products.insert({
        id: repos.products.newId(),
        sku: data.sku,
        name: data.name,
        slug: uniqueSlug(data.name),
        description: data.description ?? '',
        priceCents: data.priceCents,
        categoryId: data.categoryId,
        active: data.active ?? true,
        createdAt: now,
        updatedAt: now,
      });
      repos.stock.insert({ productId: product.id, onHand: data.initialStock ?? 0, reserved: 0 });
      events.publish(EVENTS.productCreated, { product });
      return product;
    },

    update(id, input) {
      get(id);
      const changes = validatePatch(productPatchSchema, input);
      if (changes.categoryId !== undefined) assertCategory(changes.categoryId);
      const product = repos.products.update(id, { ...changes, updatedAt: clock.now().toISOString() });
      events.publish(EVENTS.productUpdated, { product });
      return product;
    },

    // Products are never hard-deleted: past orders refer to them.
    archive(id) {
      get(id);
      const product = repos.products.update(id, { active: false, updatedAt: clock.now().toISOString() });
      events.publish(EVENTS.productArchived, { product });
    },
  };
}
