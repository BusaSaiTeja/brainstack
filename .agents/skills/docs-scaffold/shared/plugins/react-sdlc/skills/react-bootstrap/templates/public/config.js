// Public runtime settings, loaded before the application bundle.
// The container entrypoint writes the same shape for each environment.
// Credentials belong in server configuration, never in this browser-readable file.
window.__ENV__ = {
  API_BASE_URL: new URL('api', document.currentScript.src).pathname,
  ENVIRONMENT: 'development',
  APP_VERSION: 'dev',
  REQUEST_TIMEOUT_MS: 30000,
  FEATURE_FLAGS: {},
};
