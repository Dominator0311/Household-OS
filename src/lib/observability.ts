// Thin wrapper around @sentry/react-native that survives the native
// module being missing.
//
// Why this exists
// ───────────────
// Several files used to inline the same defensive pattern:
//
//   try {
//     const Sentry = require('@sentry/react-native');
//     Sentry.addBreadcrumb({ category: 'auth', message: '...', level: 'warning' });
//   } catch { /* Sentry not available */ }
//
// That pattern was duplicated in src/providers/AuthProvider.tsx and
// app/checkout.tsx. Three problems with the duplication:
//   1. The require() runs every time the catch path is taken — module
//      resolution on every error, not just once.
//   2. The shape of the addBreadcrumb call is untyped at the call site, so
//      a typo in `category` or `level` is silent.
//   3. If we ever decide to redact PII before sending, we have to find and
//      change every site individually.
//
// This module fixes all three by:
//   1. Loading Sentry exactly once at module-evaluation time via a guarded
//      require, mirroring the same defensive pattern used in
//      lib/networkStatus.ts for NetInfo.
//   2. Re-exporting a small typed surface so call sites don't see `any`.
//   3. Putting one place to add a beforeSend / scrubbing hook in the future
//      (Tier 1 work — see docs/audit-2026-04-07.md → Sentry hardening).
//
// Note: this module is NOT the Sentry init point. app/_layout.tsx imports
// @sentry/react-native directly to call Sentry.init() and Sentry.wrap().
// That import is intentional — it is the bootstrap and has no fallback.
// All other call sites in the app should use this module instead of
// importing @sentry/react-native directly.

export type BreadcrumbLevel = 'debug' | 'info' | 'warning' | 'error' | 'fatal';

export type BreadcrumbInput = {
  /** Category tag (e.g. 'auth', 'checkout', 'cart'). */
  category: string;
  /** Short human-readable message. */
  message: string;
  /** Severity. Defaults to 'info'. */
  level?: BreadcrumbLevel;
  /** Optional structured payload. Avoid PII. */
  data?: Record<string, unknown>;
};

type SentryShape = {
  addBreadcrumb: (b: BreadcrumbInput) => void;
  captureException: (e: unknown, hint?: { contexts?: Record<string, unknown> }) => void;
};

// Single guarded require at module load. If the native module is missing
// (someone added a new native dep and forgot to rebuild the dev client) we
// fall back to a null module and every export becomes a no-op. The app
// boots in degraded mode rather than crashing — same posture as the
// netinfo defensive load in lib/networkStatus.ts.
const sentry: SentryShape | null = (() => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@sentry/react-native');
    return (mod?.default ?? mod) as SentryShape;
  } catch {
    return null;
  }
})();

/**
 * Record a breadcrumb on Sentry's event scope. Silent no-op if Sentry is
 * unavailable. Never throws.
 *
 * Use this for narrative context the next exception report should include
 * — auth events, checkout milestones, network transitions, etc. Avoid
 * putting PII (phone numbers, addresses, item names) in `message` or `data`.
 */
export function addBreadcrumb(input: BreadcrumbInput): void {
  if (!sentry) return;
  try {
    sentry.addBreadcrumb({
      category: input.category,
      message: input.message,
      level: input.level ?? 'info',
      data: input.data,
    });
  } catch {
    // Sentry's own error path. Never let it crash the app.
  }
}

/**
 * Capture an exception to Sentry with optional structured context. Silent
 * no-op if Sentry is unavailable. Never throws.
 *
 * Prefer this over `console.error(error)` for caught exceptions you want
 * visibility on. Logs only the error, never the request payload.
 */
export function captureException(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  if (!sentry) return;
  try {
    sentry.captureException(error, context ? { contexts: { custom: context } } : undefined);
  } catch {
    // Same defensive posture as addBreadcrumb.
  }
}
