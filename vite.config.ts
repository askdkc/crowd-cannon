import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  build: { target: 'es2022', rollupOptions: { input: ['index.html', 'bridge.html', 'stage-2.html', 'stage-3.html', 'stage-4.html', 'stage-5.html'] } },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
