import path from 'node:path';
import { defineConfig } from 'vitest/config';

const resolve = (dir: string) => path.resolve(import.meta.dirname, dir);

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@(settings|models|utils|apis|views)\/(.*)$/, replacement: `${resolve('src')}/$1/$2` },
      { find: /^@src\/(.*)$/, replacement: `${resolve('src')}/$1` },
      { find: /^obsidian$/, replacement: resolve('test/mock_obsidian.ts') },
    ],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.ts'],  },
});
