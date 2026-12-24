import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Serves the shop's API from the Vite dev server so `npm run dev` is one process on one port.
function devApi(): Plugin {
  return {
    name: 'dev-api',
    async configureServer(server) {
      const { createDevApi } = (await server.ssrLoadModule('/dev/api.ts')) as typeof import('./dev/api');
      server.middlewares.use('/api', createDevApi());
    },
  };
}

export default defineConfig({
  plugins: [react(), devApi()],
  server: {
    port: Number(process.env.PORT ?? 4320),
    strictPort: true,
  },
});
