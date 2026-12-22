import { defineConfig } from 'vitest/config';

export default defineConfig({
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
