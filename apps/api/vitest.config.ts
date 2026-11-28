import path from 'node:path';

import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-pool-workers';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    cloudflareTest(async () => {
      const migrations = await readD1Migrations(path.join(import.meta.dirname, 'migrations'));
      return {
        miniflare: {
          compatibilityDate: '2026-08-04',
          d1Databases: { DB: 'plotlume-test' },
          bindings: {
            ENVIRONMENT: 'local',
            APP_URL: 'https://app.plotlume.test',
            ALLOWED_ORIGINS: 'https://app.plotlume.test',
            TEST_MIGRATIONS: migrations,
          },
        },
      };
    }),
  ],
  test: {
    name: 'api',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/test-setup.ts'],
  },
});
