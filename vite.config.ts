import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: { port: 5391, strictPort: true },
  preview: { port: 5391, strictPort: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['tests/**/*.test.tsx'],
    css: false,
    restoreMocks: true,
    testTimeout: 20000,
  },
});
