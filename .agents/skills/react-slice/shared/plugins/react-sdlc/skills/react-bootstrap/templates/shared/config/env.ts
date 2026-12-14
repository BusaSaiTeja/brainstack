// Validate public runtime settings once and translate their wire keys to frontend names.
// Configuration errors stop startup. Server credentials never belong in this value.
import { z } from 'zod';

const rawEnvSchema = z.object({
  API_BASE_URL: z.string().min(1, 'API_BASE_URL is required'),
  ENVIRONMENT: z.enum(['development', 'staging', 'production']),
  APP_VERSION: z.string().default('0.0.0'),
  // `coerce` matters: an entrypoint doing envsubst writes STRINGS, so a
  // deployed container would otherwise fail validation on a value that is
  // correct but quoted.
  REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  FEATURE_FLAGS: z.record(z.string(), z.boolean()).default({}),
});

export interface AppEnv {
  apiBaseUrl: string;
  environment: 'development' | 'staging' | 'production';
  appVersion: string;
  requestTimeoutMs: number;
  featureFlags: Record<string, boolean>;
}

declare global {
  interface Window {
    __ENV__?: unknown;
  }
}

function readEnv(): AppEnv {
  const raw = typeof window === 'undefined' ? undefined : window.__ENV__;
  const parsed = rawEnvSchema.safeParse(raw ?? {});

  if (!parsed.success) {
    // Fail loudly at startup rather than at the first request. A container
    // that boots and then 404s every call is far harder to diagnose than one
    // that refuses to boot and names the offending field.
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new Error(
      `Invalid runtime config in window.__ENV__ — ${issues}. ` +
        'Check public/config.js (dev) or the container entrypoint (deployed).'
    );
  }

  const data = parsed.data;
  return {
    apiBaseUrl: data.API_BASE_URL,
    environment: data.ENVIRONMENT,
    appVersion: data.APP_VERSION,
    requestTimeoutMs: data.REQUEST_TIMEOUT_MS,
    featureFlags: data.FEATURE_FLAGS,
  };
}

export const env: AppEnv = readEnv();

export const isProduction = (): boolean => env.environment === 'production';
