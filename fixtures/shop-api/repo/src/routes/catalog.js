import { STOREFRONT } from './roles.js';

export function registerCatalogRoutes(router, { services }) {
  router.get('/catalog/summary', { roles: STOREFRONT }, () => ({
    body: services.catalog.summary(),
  }));

  router.get('/feeds/catalog', { roles: STOREFRONT }, () => ({
    body: services.catalog.feed(),
  }));
}

// Listing reads answer 304 Not Modified when the client sends the ETag of the
// catalog version it already has. Wraps routes registered elsewhere so their
// handlers stay plain.
export function makeCatalogReadsConditional(router, { services }, patterns) {
  for (const route of router.routes) {
    if (route.method !== 'GET' || !patterns.includes(route.pattern)) continue;
    const handler = route.handler;
    route.handler = async (ctx) => {
      const etag = `W/"catalog-${services.catalogCache.version()}"`;
      if (ctx.req.headers['if-none-match'] === etag) return { status: 304, headers: { etag } };
      const result = await handler(ctx);
      return { ...result, headers: { ...result.headers, etag } };
    };
  }
}
