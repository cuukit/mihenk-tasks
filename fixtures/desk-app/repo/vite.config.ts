import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createApp } from './server/src/app.ts';

const port = Number(process.env.PORT ?? 4330);

/** How late the API answers, in milliseconds: about what the office sees, so loading states are not invisible here. */
const apiDelay = Number(process.env.DESK_API_DELAY_MS ?? 120);

// Serves the API from the Vite dev server so `npm run dev` is one process on one port.
function deskApi(): Plugin {
  return {
    name: 'desk-api',
    configureServer(server) {
      const handler = createApp({ seed: true });
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith('/api/')) {
          setTimeout(() => handler(req, res), apiDelay);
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
  server: { port, strictPort: true },
  build: { outDir: '../dist', emptyOutDir: true },
});
