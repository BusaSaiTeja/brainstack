import { createServer } from 'node:http';

function sendJson(res, status, payload, contentType = 'application/json') {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function problem(res, status, title) {
  sendJson(res, status, { type: 'about:blank', title, status }, 'application/problem+json');
}

export function createServiceServer(settings, { ready = async () => true, log = () => {} } = {}) {
  const base = settings.basePath;
  const server = createServer(async (req, res) => {
    const start = Date.now();
    const requestId = req.headers['x-request-id'] || '';
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (url.pathname === `${base}/health/live`) {
        if (req.method !== 'GET') {
          res.setHeader('Allow', 'GET');
          return problem(res, 405, 'Method not allowed.');
        }
        return sendJson(res, 200, { ok: true });
      }
      if (url.pathname === `${base}/health/ready`) {
        if (req.method !== 'GET') {
          res.setHeader('Allow', 'GET');
          return problem(res, 405, 'Method not allowed.');
        }
        const ok = await ready().catch(() => false);
        return ok ? sendJson(res, 200, { ready: true }) : problem(res, 503, 'Service dependencies unavailable.');
      }
      return problem(res, 404, 'Not found.');
    } catch {
      return problem(res, 500, 'Internal service error.');
    } finally {
      log('http_request', {
        request_id: typeof requestId === 'string' ? requestId : '',
        method: req.method,
        path: (req.url ?? '/').split('?', 1)[0],
        status: res.statusCode,
        duration_ms: Date.now() - start,
      });
    }
  });
  server.requestTimeout = 20_000;
  server.headersTimeout = 10_000;
  server.keepAliveTimeout = 65_000;
  return server;
}
