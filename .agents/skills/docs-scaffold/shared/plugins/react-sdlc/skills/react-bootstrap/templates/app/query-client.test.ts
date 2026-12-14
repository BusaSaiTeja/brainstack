// Proves Query and transport retries do not multiply: the transport is the one retry owner.
import axios, { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosAdapter, AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { installRetryInterceptor } from '@/shared/api/retry-interceptor';
import { createQueryClient } from './query-client';

describe('createQueryClient', () => {
  it('turns Query retries off for queries and mutations', () => {
    const defaults = createQueryClient().getDefaultOptions();
    expect(defaults.queries?.retry).toBe(false);
    expect(defaults.mutations?.retry).toBe(false);
  });

  it('makes exactly the transport attempt budget for one failing query', async () => {
    let attempts = 0;
    const adapter: AxiosAdapter = (config) => {
      attempts += 1;
      const response: AxiosResponse = { data: {}, status: 503, statusText: '503', headers: new AxiosHeaders(), config };
      return Promise.reject(new AxiosError('Unavailable', '503', config, null, response));
    };
    const client = axios.create({ adapter });
    installRetryInterceptor(client, { maxAttempts: 3, baseDelayMs: 1, totalBudgetMs: 10_000 });

    const queryClient = createQueryClient();
    await expect(
      queryClient.fetchQuery({ queryKey: ['probe'], queryFn: ({ signal }) => client.get('/probe', { signal }) }),
    ).rejects.toThrow();
    expect(attempts).toBe(3);
  });
});
