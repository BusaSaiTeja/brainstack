import { fileURLToPath, URL } from 'node:url';
import { existsSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, process.cwd(), '');
  const base = environment.APP_BASE_PATH || '/';
  if (!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(base)) {
    throw new Error('APP_BASE_PATH must be / or a slash-delimited path such as /my-app/.');
  }
  return {
  base,
  plugins: [react(), tailwindcss(), {
    name: 'local-runtime-config',
    apply: 'serve',
    transformIndexHtml: {
      order: 'post',
      handler: () => existsSync('public/config.local.js')
        ? [{ tag: 'script', attrs: { src: `${base}config.local.js` }, injectTo: 'head' }]
        : [],
    },
  }],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'happy-dom',
    setupFiles: ['./vitest.setup.ts'],
    globals: false,
    include: ['src/**/__tests__/**/*.test.{ts,tsx}', 'examples/**/__tests__/**/*.test.{ts,tsx}'],
  },
  };
});
