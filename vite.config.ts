/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: { sourcemap: false },
  esbuild: mode === 'production' ? { drop: ['console', 'debugger'] } : {},
  test: { environment: 'node', include: ['src/**/__tests__/**/*.test.ts'] },
}));
