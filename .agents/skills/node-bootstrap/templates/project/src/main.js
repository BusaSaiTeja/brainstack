import { once } from 'node:events';
import { loadConfig } from './config.js';
import { createServiceServer } from './http.js';

const log = (event, fields = {}) =>
  console.log(JSON.stringify({ time: new Date().toISOString(), event, ...fields }));

let server;
try {
  const settings = loadConfig();
  server = createServiceServer(settings, { log });
  server.listen(settings.port, settings.host);
  await once(server, 'listening');
  server.on('error', () => {
    log('server_error');
    process.exit(1);
  });
  log('service_listening', { port: settings.port, base_path: settings.basePath });
} catch {
  log('startup_failed');
  process.exit(1);
}

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => {
    log('shutdown_started', { signal });
    const deadline = setTimeout(() => process.exit(1), 10_000);
    deadline.unref();
    server.close(() => {
      clearTimeout(deadline);
      process.exit(0);
    });
  });
}
