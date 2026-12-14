# Build and hosting

`npm run build` checks TypeScript and creates `dist/`. `npm run preview` serves the built files for local checks. [Vite configuration](../vite.config.ts) defaults the base path to `/` and accepts a slash-delimited `APP_BASE_PATH` for builds served under a subdirectory.

GitHub Pages is the learning-site skill's default host. Deployment and deep-link handling are pending.
