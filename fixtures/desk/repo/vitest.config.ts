import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Dates are rendered in UTC; keep the process zone fixed too so nothing depends on the machine.
process.env.TZ = 'UTC';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['**/*.test.{ts,tsx}'],
    // server/ runs on node:test (see `npm run test:server`).
    exclude: ['**/node_modules/**', '**/.git/**', 'server/**', 'dist/**'],
    setupFiles: ['./tests/support/setup.ts'],
    testTimeout: 15_000,
  },
});
