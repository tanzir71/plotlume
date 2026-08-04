import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'openapi',
    environment: 'node',
    include: ['openapi/**/*.test.ts'],
  },
});
