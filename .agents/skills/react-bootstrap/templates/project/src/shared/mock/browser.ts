// Opt-in MSW browser transport. It starts only when the application explicitly calls it in development.
// Run `npx msw init public --save` before enabling a worker; the starter does not fabricate handlers.
import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';
export const worker = setupWorker(...handlers);
