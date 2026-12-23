import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      // Keep runs stable across machines: money and dates are locale and zone sensitive.
      env: { TZ: 'UTC' },
      restoreMocks: true,
      // Whole-app flows (checkout, admin) render every page; leave room on a busy machine.
      testTimeout: 15_000,
    },
  }),
);
