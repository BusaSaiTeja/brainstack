import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import test from 'node:test';
import { loadConfig } from '../src/config.js';
import { createServiceServer } from '../src/http.js';

test('loadConfig rejects invalid ports and base paths', () => {
  assert.throws(() => loadConfig({ PORT: '70000' }), /Invalid PORT/);
  assert.throws(() => loadConfig({ BASE_PATH: '/bad path' }), /Invalid BASE_PATH/);
  assert.equal(loadConfig({ PORT: '4100', BASE_PATH: '/api-test' }).port, 4100);
});

test('health/live and health/ready enforce methods and fail closed', async (t) => {
  let depOk = false;
  const server = createServiceServer(loadConfig({}), { ready: async () => depOk });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/service`;

  const live = await fetch(`${base}/health/live`);
  assert.equal(live.status, 200);
  assert.deepEqual(await live.json(), { ok: true });

  const notReady = await fetch(`${base}/health/ready`);
  assert.equal(notReady.status, 503);
  assert.equal(notReady.headers.get('content-type'), 'application/problem+json');

  depOk = true;
  const ready = await fetch(`${base}/health/ready`);
  assert.equal(ready.status, 200);

  const methodErr = await fetch(`${base}/health/live`, { method: 'POST' });
  assert.equal(methodErr.status, 405);
  assert.equal(methodErr.headers.get('allow'), 'GET');
});
