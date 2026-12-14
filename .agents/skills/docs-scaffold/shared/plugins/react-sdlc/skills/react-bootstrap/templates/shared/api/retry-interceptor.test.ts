// Proves the retry owner's attempt cap, method safety, total budget, and cancellation.
import axios, { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosAdapter, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installRetryInterceptor } from './retry-interceptor';
import type { RetryOptions } from './retry-interceptor';

function failingClient(status: number, options: RetryOptions, headers: Record<string, string> = {}): {
  client: AxiosInstance;
  calls: InternalAxiosRequestConfig[];
} {
  const calls: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = (config) => {
    calls.push(config);
    const response: AxiosResponse = { data: {}, status, statusText: String(status), headers: new AxiosHeaders(headers), config };
    return Promise.reject(new AxiosError('Request failed', String(status), config, null, response));
  };
  const client = axios.create({ baseURL: '/api', adapter });
  installRetryInterceptor(client, options);
  return { client, calls };
}

describe('installRetryInterceptor', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('makes at most maxAttempts network attempts for a failing GET', async () => {
    const { client, calls } = failingClient(503, { maxAttempts: 3, baseDelayMs: 1, totalBudgetMs: 10_000 });
    await expect(client.get('/thing')).rejects.toThrow();
    expect(calls).toHaveLength(3);
  });

  it('never retries a POST', async () => {
    const { client, calls } = failingClient(503, { maxAttempts: 3, baseDelayMs: 1 });
    await expect(client.post('/thing', {})).rejects.toThrow();
    expect(calls).toHaveLength(1);
  });

  it('does not start a retry that cannot finish inside the total budget', async () => {
    const { client, calls } = failingClient(429, { maxAttempts: 3, totalBudgetMs: 2_000 }, { 'retry-after': '30' });
    await expect(client.get('/thing')).rejects.toThrow();
    expect(calls).toHaveLength(1);
  });

  it('caps each retry timeout at the remaining budget', async () => {
    const { client, calls } = failingClient(503, { maxAttempts: 2, baseDelayMs: 1, totalBudgetMs: 5_000 });
    await expect(client.get('/thing', { timeout: 60_000 })).rejects.toThrow();
    expect(calls).toHaveLength(2);
    expect(calls[1]?.timeout).toBeLessThanOrEqual(5_000);
  });

  it('stops during backoff when the caller aborts', async () => {
    // Pin the jitter to its maximum so the backoff is certainly still running at abort time.
    vi.spyOn(Math, 'random').mockReturnValue(1);
    const { client, calls } = failingClient(503, { maxAttempts: 3, baseDelayMs: 5_000, maxDelayMs: 5_000, totalBudgetMs: 60_000 });
    const controller = new AbortController();
    const pending = client.get('/thing', { signal: controller.signal });
    setTimeout(() => {
      controller.abort();
    }, 20);
    await expect(pending).rejects.toMatchObject({ code: 'ERR_CANCELED' });
    expect(calls).toHaveLength(1);
  });
});
