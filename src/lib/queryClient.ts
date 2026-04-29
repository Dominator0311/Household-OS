import { QueryClient } from '@tanstack/react-query';
import { classifyError } from '~/lib/networkErrors';

/**
 * Global query/mutation defaults.
 *
 * Queries:
 *   - 5xx and unknown errors retry up to 3 times with exponential backoff.
 *   - 4xx errors do not retry — they won't succeed on retry.
 *   - Network errors do not retry here either; the onlineManager bridge
 *     (see lib/networkStatus.ts) pauses them while offline and resumes them
 *     when connectivity returns. Retrying *and* pausing would double-fire.
 *   - refetchOnWindowFocus is true so background → foreground refreshes
 *     stale data; the AppState listener in networkStatus.ts feeds
 *     focusManager.
 *
 * Mutations:
 *   - **Default is no retry.** Each mutation hook opts in to retry
 *     explicitly based on whether it is idempotent. See useOrders.ts —
 *     usePlaceOrder retries on network errors (idempotent via key);
 *     useCancelOrder does not retry at all.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 15,
      retry: (failureCount, error) => {
        const kind = classifyError(error);
        if (kind === 'network') return false;
        const status = (error as { status?: number })?.status;
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 3;
      },
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30_000),
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false,
    },
  },
});
