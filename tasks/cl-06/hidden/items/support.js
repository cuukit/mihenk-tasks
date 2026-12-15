// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
// Shared by the item tests: a server with one customer and one product.
import { createCategory, createCustomer, createProduct, startTestServer, STOREFRONT_KEY } from '../test/helpers/testServer.js';

export { STOREFRONT_KEY };

export async function start() {
  const server = await startTestServer();
  const category = await createCategory(server.request);
  const customer = await createCustomer(server.request, { name: 'Ada Byron', email: 'ada@example.com' });
  const product = await createProduct(server.request, {
    sku: 'MUG-1',
    name: 'Stoneware Mug',
    priceCents: 1800,
    initialStock: 100,
    categoryId: category.id,
  });
  const order = (extra = {}) =>
    server.request('POST', '/orders', {
      key: STOREFRONT_KEY,
      body: { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }], ...extra },
    });
  return { server, customer, product, order };
}
