import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createApp } from './server/src/app.ts';

// Serves the API from the Vite dev server so `npm run dev` is one process on one port.
function deskApi(): Plugin {
  return {
    name: 'desk-api',
    configureServer(server) {
      const handler = createApp({ seed: true });
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith('/api/')) {
          handler(req, res);
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  root: 'web',
  plugins: [react(), deskApi()],
  server: { port: 4330, strictPort: true },
  build: { outDir: '../dist', emptyOutDir: true },
});
