import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@mdx-js/rollup';
import { defineConfig, loadEnv } from 'vite';
import { viteLessons } from './scripts/vite-lessons.ts';

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, process.cwd(), '');
  const base = environment.APP_BASE_PATH || '/';
  if (!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(base)) {
    throw new Error('APP_BASE_PATH must be / or a slash-delimited path such as /my-app/.');
  }
  return {
    base,
    plugins: [viteLessons(), { ...mdx({ include: /\.mdx$/, exclude: /\0brainstack-lesson:/ }), enforce: 'pre' }, react(), tailwindcss()],
    server: { watch: { ignored: ['**/.brain/**', '**/.agents/**', '**/.github/skills/**', '**/.code-review-graph/**', '**/graphify-out/**'] } },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
  };
});
