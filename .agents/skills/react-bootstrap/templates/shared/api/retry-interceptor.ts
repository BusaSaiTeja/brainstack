// DESTINATION: src/shared/api/retry-interceptor.ts
//
// Parallel to flutter-bootstrap's core/network/retry_interceptor.dart, and
// adopted for the same reason: hand-written rather than taking a third-party
// retry package whose default status table applies REGARDLESS OF METHOD.
//
// THE ONE RETRY OWNER. This interceptor is the only layer that retries a
// request. TanStack Query's retry is off (src/app/query-client.ts), so one
// failing GET makes at most `maxAttempts` network attempts, never
// maxAttempts x (Query retries + 1).
//
// THE TOTAL BUDGET. `totalBudgetMs` bounds the whole request: elapsed time,
// backoff delays, and each retry's own timeout. A retry that cannot finish
// inside the remaining budget is not started.
//
// THE SAFETY RULE, and it is not stylistic: a POST that timed out client-side
// may well have COMMITTED server-side. Replaying it double-charges the card,
// double-creates the record, double-sends the email. Only methods that are
// idempotent by definition are retried here.
import { CanceledError, isAxiosError } from 'axios';
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

export interface RetryOptions {
  /** Total attempts including the first. 3 means one request plus at most two retries. */
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  /** Wall-clock budget for all attempts and delays together. */
  totalBudgetMs?: number;
  /**
   * PUT and DELETE are idempotent per RFC 9110 — but only if the SERVER
   * implements them that way. Left off by default: a DELETE that decrements a
   * counter is a real thing that exists in real codebases. Opt in per project
   * once you have checked, not because the RFC says you may.
   */
  retryPutAndDelete?: boolean;
}

interface RetryConfig extends InternalAxiosRequestConfig {
  __retryAttempt?: number;
  __requestStartedAt?: number;
}

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);
/** A retry with less time than this left is not worth starting. */
const MIN_ATTEMPT_MS = 250;

function isRetryableMethod(method: string | undefined, allowPutDelete: boolean): boolean {
  const verb = (method ?? 'get').toLowerCase();
  if (verb === 'get' || verb === 'head' || verb === 'options') return true;
  return allowPutDelete && (verb === 'put' || verb === 'delete');
}

function backoffMs(attempt: number, base: number, max: number): number {
  const exponential = Math.min(base * 2 ** attempt, max);
  // Full jitter. Without it, N clients that failed on the same server blip all
  // retry at the same instant and reproduce the blip they are recovering from.
  return Math.random() * exponential;
}

function retryAfterMs(headers: unknown): number | null {
  if (typeof headers !== 'object' || headers === null) return null;
  const getter = (headers as { get?: unknown }).get;
  const raw: unknown = typeof getter === 'function'
    ? (getter as (name: string) => unknown).call(headers, 'retry-after')
    : (headers as Record<string, unknown>)['retry-after'];
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = typeof raw === 'string' ? Date.parse(raw) : Number.NaN;
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

/** Waits, but stops at once when the caller aborts: a canceled query must not keep retrying. */
function sleep(ms: number, config: InternalAxiosRequestConfig): Promise<void> {
  const signal = config.signal as AbortSignal | undefined;
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new CanceledError(undefined, undefined, config));
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(new CanceledError(undefined, undefined, config));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function installRetryInterceptor(client: AxiosInstance, options: RetryOptions = {}): void {
  const {
    maxAttempts = 3,
    baseDelayMs = 300,
    maxDelayMs = 5_000,
    totalBudgetMs = 30_000,
    retryPutAndDelete = false,
  } = options;

  // Stamp the first attempt only; replays carry the same config forward.
  client.interceptors.request.use((config: RetryConfig) => {
    config.__requestStartedAt ??= Date.now();
    return config;
  });

  client.interceptors.response.use(undefined, async (error: unknown) => {
    if (!isAxiosError(error)) throw error;

    const config = error.config as RetryConfig | undefined;
    if (!config) throw error;

    // Never retry a caller-cancelled request: the caller is gone, and a retry
    // would resolve into a cache nobody is watching.
    if (error.code === 'ERR_CANCELED') throw error;

    if (!isRetryableMethod(config.method, retryPutAndDelete)) throw error;

    const status = error.response?.status;
    const isTransport = error.response === undefined; // network failure / timeout
    if (!isTransport && (status === undefined || !RETRYABLE_STATUS.has(status))) {
      throw error;
    }

    const attempt = config.__retryAttempt ?? 0;
    if (attempt >= maxAttempts - 1) throw error;

    // A server that told us when to come back outranks our own backoff curve.
    const serverDelay = status === 429 || status === 503 ? retryAfterMs(error.response?.headers) : null;
    const delay = serverDelay ?? backoffMs(attempt, baseDelayMs, maxDelayMs);
    const elapsed = Date.now() - (config.__requestStartedAt ?? Date.now());
    const remaining = totalBudgetMs - elapsed - delay;
    if (remaining < MIN_ATTEMPT_MS) throw error;

    config.__retryAttempt = attempt + 1;
    // The retry's own timeout cannot outlast the budget.
    config.timeout = config.timeout ? Math.min(config.timeout, remaining) : remaining;

    await sleep(delay, config);
    return client.request(config);
  });
}
