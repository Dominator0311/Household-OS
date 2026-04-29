/**
 * Network error classification.
 *
 * The app distinguishes three error categories at the boundary between the
 * client and the backend:
 *
 *   - **network**: the request never reached the server (offline, DNS,
 *     timeout, AbortError, fetch failure). Safe to retry with the same
 *     payload — including mutations protected by an idempotency key.
 *
 *   - **server**: the request reached the server and got a non-2xx response.
 *     Retrying without changing the input is unlikely to help; the user
 *     usually needs to fix something or contact support.
 *
 *   - **unknown**: anything else. Treated as server by default — we'd rather
 *     not auto-retry an opaque failure.
 *
 * This module is the single source of truth for that classification. Both
 * the queryClient retry policy and checkout's retry UI consume it, so the
 * "is this retryable?" question has exactly one answer in the codebase.
 */

export type NetworkErrorKind = 'network' | 'server' | 'unknown';

/**
 * Classify an arbitrary thrown value. Defensive against unknown shapes —
 * never throws, always returns a kind.
 */
export function classifyError(error: unknown): NetworkErrorKind {
  if (error == null) return 'unknown';

  // Native fetch failures surface as TypeError on RN.
  if (error instanceof TypeError) return 'network';

  if (error instanceof Error) {
    const name = error.name;
    if (name === 'AbortError') return 'network';

    const message = error.message.toLowerCase();
    if (
      message.includes('network request failed') ||
      message.includes('failed to fetch') ||
      message.includes('network error') ||
      message.includes('timeout') ||
      message.includes('timed out') ||
      message.includes('offline') ||
      message.includes('no internet') ||
      message.includes('connection')
    ) {
      return 'network';
    }
  }

  // Supabase / PostgREST errors expose a status when they reach the server.
  const status = (error as { status?: number }).status;
  if (typeof status === 'number' && status > 0) return 'server';

  // Edge function errors from supabase-js wrap the response.
  const context = (error as { context?: { status?: number } }).context;
  if (context && typeof context.status === 'number' && context.status > 0) {
    return 'server';
  }

  return 'unknown';
}

export function isNetworkError(error: unknown): boolean {
  return classifyError(error) === 'network';
}
