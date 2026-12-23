import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { devApi } from './dev/api';

export default defineConfig({
  plugins: [react(), devApi()],
  server: {
    port: Number(process.env.PORT ?? 4320),
    strictPort: true,
  },
});
