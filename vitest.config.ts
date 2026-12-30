import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@quest-log/core': fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
      '@quest-log/sdk': fileURLToPath(new URL('./packages/sdk/src/index.ts', import.meta.url)),
    },
  },
  test: {
    include: [
      'packages/*/test/**/*.test.ts',
      'plugins/*/test/**/*.test.ts',
      'scripts/test/**/*.test.ts',
    ],
    exclude: [
      '**/node_modules/**',
      'packages/web/test/e2e/**',
    ],
  },
});
