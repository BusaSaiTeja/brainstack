function integer(env, name, fallback, min, max) {
  const raw = env[name] ?? String(fallback);
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`Invalid ${name}.`);
  }
  return value;
}

export function loadConfig(env = process.env) {
  const host = (env.HOST ?? '127.0.0.1').trim();
  if (!host) throw new Error('Missing HOST.');
  const port = integer(env, 'PORT', 4000, 1, 65535);
  const basePath = (env.BASE_PATH ?? '/service').trim();
  if (!/^\/[a-z0-9-]+$/.test(basePath)) throw new Error('Invalid BASE_PATH.');
  const readinessTimeoutMs = integer(env, 'READINESS_CHECK_TIMEOUT_MS', 1500, 100, 15000);
  return { host, port, basePath, readinessTimeoutMs };
}
