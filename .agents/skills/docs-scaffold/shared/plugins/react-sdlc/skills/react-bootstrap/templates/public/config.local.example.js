// Copy to public/config.local.js for local browser-visible overrides.
// The Vite development server loads it after config.js only when the file exists.
// Never place credentials here. Production does not load this optional script.
Object.assign(window.__ENV__, {
  // API_BASE_URL: '/api-personal',
});
