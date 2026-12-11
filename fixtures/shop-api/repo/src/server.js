import { createApp } from './app.js';

const app = createApp({ env: process.env, seed: process.env.SHOP_SEED !== '0' });

app.server.listen(app.config.port, () => {
  process.stdout.write(`shop-api listening on http://localhost:${app.config.port}\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    app.server.close(() => process.exit(0));
  });
}
