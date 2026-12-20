/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // Served from the custom domain root (college.cooldad.computer).
  base: '/',
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
