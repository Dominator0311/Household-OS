// Shared utilities for Supabase Edge Functions.
//
// Three small helpers, all defensive and side-effect free (except logError
// which writes to stdout). Imported by place-order, cancel-order,
// vendor-action, and seed-household.
//
// Created in response to the 2026-04-07 audit:
//   - mapRpcError closes Security CRIT-1 / Database HIGH-05: edge functions
//     used to return rpcError.message verbatim, leaking schema, UUIDs, and
//     order state to clients. We now map error codes to a small set of
//     generic, safe client-facing messages.
//   - escapeHtml closes Security HIGH-2: vendor-action's renderHtml used
//     unescaped string interpolation. Today only known-safe strings reach
//     the templates, but a future code path that introduces a tainted value
//     would silently become an XSS vector. Defense in depth.
//   - logError closes Security HIGH-4: edge functions logged the entire
//     error object via console.error, which on Postgres errors meant the
//     full request payload (item names, delivery notes — both PII) ended
//     up in Supabase Edge Function logs. Now we log only the error code
//     and message.
//
// All three are pure TypeScript with zero Deno-specific dependencies and
// can be unit-tested if a Deno test harness is added later.

export type RpcErrorShape = {
  code?: string;
  message?: string;
};

export type MappedError = {
  /** HTTP status to return to the client. */
  status: number;
  /** Generic, user-safe message. Never contains schema/PII/internal state. */
  message: string;
};

/**
 * Map a Postgres RPC error to a generic client-facing response.
 *
 * Recognized codes:
 *   - 28000: caller's JWT was missing or unverified inside the SECURITY
 *     DEFINER function (the auth.uid() NULL tripwire from migration 036).
 *     Mapped to HTTP 401.
 *   - P0002: standard Postgres "no_data_found". Mapped to HTTP 404. Used
 *     by rpc_cancel_order when the order id doesn't exist.
 *   - P0001 (raise_exception) and everything else: HTTP 400 with a generic
 *     "request could not be completed" message. The real error stays on
 *     the server (logged via logError) for debugging; the client never
 *     sees it.
 *
 * The caller is responsible for logging the original error via logError
 * BEFORE calling this — we deliberately do not log inside mapRpcError so
 * the caller can add context (function name, order id) to the log line.
 */
export function mapRpcError(err: RpcErrorShape | null | undefined): MappedError {
  const code = err?.code;

  if (code === '28000') {
    return { status: 401, message: 'Authentication required' };
  }

  if (code === 'P0002') {
    return { status: 404, message: 'Not found' };
  }

  // P0001 (raise_exception) and any unrecognized code.
  return {
    status: 400,
    message: 'Request could not be completed. Please try again.',
  };
}

/**
 * Escape a string for safe interpolation into an HTML template. Replaces
 * the five characters that have special meaning in HTML attribute and
 * element content contexts.
 *
 * Only used by vendor-action's renderHtml. If you find yourself reaching
 * for this elsewhere, prefer a real templating library.
 */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Sanitized error logger. Writes a single console.error line containing
 * the prefix, the error code (if present), and the error message. Never
 * logs the full error object — that path can leak request bodies, JWTs,
 * and other sensitive data into Supabase Edge Function logs.
 *
 * Use this in every catch block in every edge function. Replaces the
 * pattern `console.error('place-order error:', error)` which is unsafe.
 */
export function logError(prefix: string, error: unknown): void {
  if (error instanceof Error) {
    const code = (error as { code?: string }).code;
    const codeTag = code ? ` [${code}]` : '';
    console.error(`${prefix}${codeTag}: ${error.message}`);
    return;
  }
  console.error(`${prefix}: unknown error`);
}
