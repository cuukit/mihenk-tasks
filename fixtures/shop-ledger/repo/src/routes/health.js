export function registerHealthRoutes(router) {
  router.get('/health', { public: true }, () => ({ body: { status: 'ok' } }));
}
