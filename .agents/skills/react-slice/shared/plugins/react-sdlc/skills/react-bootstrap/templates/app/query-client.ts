// DESTINATION: src/app/query-client.ts
//
// The server-state cache's configuration. There is no flutter parallel for
// this file — it is the piece a React app needs that a bloc app does not.
//
// ONE RETRY OWNER. The axios retry interceptor (src/shared/api/retry-interceptor.ts)
// owns every retry, inside RETRY_POLICY's attempt and time budget. Query retry is
// OFF. Left at defaults the two multiply: TanStack Query's own 3 retries on top
// of 3 transport attempts turns one failing GET into up to 12 requests, and even
// "one extra Query retry" doubles the transport budget to 6. A refreshed token is
// already replayed by the auth interceptor, so Query needs no retry for that case.
import { QueryClient } from '@tanstack/react-query';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        // 30s: long enough that tab-switching and route changes don't re-fetch
        // constantly, short enough that data does not feel frozen. Override
        // per-query for genuinely static reference data.
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        // Default true is a common source of "why did it refetch when I
        // alt-tabbed" — off here, and turned on per-query for live dashboards.
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        // NEVER retry mutations by default. A POST that timed out may have
        // committed server-side; the same double-charge reasoning as the retry
        // interceptor's idempotency rule.
        retry: false,
      },
    },
  });
}
