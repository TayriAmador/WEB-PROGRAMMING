import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    clearMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/services/**/*.ts', 'src/middleware/**/*.ts'],
      exclude: ['src/generated/**'],
    },
  },
});
