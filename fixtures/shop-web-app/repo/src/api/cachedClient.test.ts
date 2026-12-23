import { describe, expect, it, vi } from 'vitest';
import { makeProduct } from '../test/factories';
import { CATALOG_TTL_MS, withCatalogCache } from './cachedClient';
import { createMemoryClient } from './memoryClient';

function setup() {
  let clock = 1_000_000;
  const api = createMemoryClient({ products: [makeProduct({ id: 'mug', name: 'Mug', price: 1800 })] });
  const listProducts = vi.spyOn(api, 'listProducts');
  const getProduct = vi.spyOn(api, 'getProduct');
  const cached = withCatalogCache(api, { now: () => clock });
  return { api, cached, listProducts, getProduct, advance: (ms: number) => (clock += ms) };
}

describe('withCatalogCache', () => {
  it('reuses the listing and single products within the time limit', async () => {
    const { cached, listProducts, getProduct, advance } = setup();

    await cached.listProducts();
    await cached.listProducts();
    await cached.getProduct('mug');
    advance(CATALOG_TTL_MS - 1);
    await cached.getProduct('mug');

    expect(listProducts).toHaveBeenCalledTimes(1);
    expect(getProduct).toHaveBeenCalledTimes(1);
  });

  it('loads again once an entry is too old', async () => {
    const { cached, listProducts, advance } = setup();

    await cached.listProducts();
    advance(CATALOG_TTL_MS);
    await cached.listProducts();

    expect(listProducts).toHaveBeenCalledTimes(2);
  });

  it('does not keep a failed read', async () => {
    const { cached, getProduct } = setup();

    await expect(cached.getProduct('nope')).rejects.toThrow('Product nope not found');
    await expect(cached.getProduct('nope')).rejects.toThrow('Product nope not found');

    expect(getProduct).toHaveBeenCalledTimes(2);
  });

  it('serves the saved product after an update without asking again', async () => {
    const { cached, getProduct } = setup();
    await cached.getProduct('mug');

    await cached.updateProduct('mug', { price: 1500 });

    expect((await cached.getProduct('mug')).price).toBe(1500);
    expect(getProduct).toHaveBeenCalledTimes(1);
  });

  it('passes everything else straight through', async () => {
    const api = createMemoryClient();
    const listOrders = vi.spyOn(api, 'listOrders');
    const cached = withCatalogCache(api);

    await cached.listOrders();
    await cached.listOrders();

    expect(listOrders).toHaveBeenCalledTimes(2);
  });
});
