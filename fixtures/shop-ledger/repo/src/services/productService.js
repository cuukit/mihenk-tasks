import { ConflictError, NotFoundError } from '../http/errors.js';
import { paginate } from '../util/pagination.js';
import { productPatchSchema, productSchema } from '../validation/productSchema.js';
import { validate, validatePatch } from '../validation/schema.js';
import { byNameThenId } from './sorting.js';

export function createProductService({ repos, clock }) {
  function get(id) {
    const product = repos.products.get(id);
    if (!product) throw new NotFoundError(`Product ${id} not found`);
    return product;
  }

  return {
    get,

    // Active products only; `q` narrows by name.
    list({ q } = {}, pagination) {
      let products = repos.products.list().filter((p) => p.active);
      if (q !== undefined && q !== '') {
        products = products.filter((p) => p.name.includes(q));
      }
      products.sort(byNameThenId);
      return paginate(products, pagination);
    },

    create(input) {
      const data = validate(productSchema, input);
      if (repos.products.findBySku(data.sku)) {
        throw new ConflictError('SKU_IN_USE', `SKU ${data.sku} is already used by another product`);
      }
      const now = clock.now().toISOString();
      const product = repos.products.insert({
        id: repos.products.newId(),
        sku: data.sku,
        name: data.name,
        priceCents: data.priceCents,
        active: data.active ?? true,
        createdAt: now,
        updatedAt: now,
      });
      repos.stock.insert({ productId: product.id, onHand: data.initialStock ?? 0, reserved: 0 });
      return product;
    },

    update(id, input) {
      get(id);
      const changes = validatePatch(productPatchSchema, input);
      return repos.products.update(id, { ...changes, updatedAt: clock.now().toISOString() });
    },
  };
}
