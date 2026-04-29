// Single source of truth for "turn an unknown thrown value into a
// user-facing string." Imported by every catch block in the auth flow,
// and available for any future caller that needs to surface an error
// message in a UI without leaking unsanitized internal text.
//
// Why this exists
// ───────────────
// Several catch blocks in the auth flow used `catch (error: any)` followed
// by `error.message || 'Sign-in failed'`. Three problems:
//   1. `any` discards type safety. If Supabase ever throws a non-Error
//      shape, the chain `error.message` produces `undefined`, which the
//      || coalesce silently turns into the fallback string. The user sees
//      "Sign-in failed" with no detail and no breadcrumb of why.
//   2. Supabase auth errors come back with codes like `otp_expired`,
//      `invalid_otp`, `over_request_rate_limit` — useful for the user but
//      currently surfaced verbatim, which reads as a developer string,
//      not a user message.
//   3. Each catch block decides its own fallback string, so error UX is
//      inconsistent across screens.
//
// This module fixes all three: typed `unknown` input, narrowed safely,
// known Supabase auth codes mapped to friendly text, and a single fallback
// for unrecognized shapes.
//
// Closes TS C1 + Security LOW-2 + LOW-3 from docs/audit-2026-04-07.md.

/**
 * Map of known Supabase auth error codes to user-facing messages. Keep this
 * conservative — a wrong message is worse than a generic one. Add new
 * entries only when we observe them in production logs.
 *
 * Supabase auth errors expose `code` on the error object as of supabase-js
 * v2.x. The exact code list is at:
 *   https://supabase.com/docs/reference/javascript/auth-error-codes
 */
const AUTH_CODE_MESSAGES: Record<string, string> = {
  otp_expired: 'Verification code expired. Please request a new one.',
  invalid_otp: 'Incorrect verification code. Please try again.',
  invalid_credentials: 'Incorrect credentials. Please try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a minute and try again.',
  over_email_send_rate_limit: 'Too many requests. Please wait before trying again.',
  over_sms_send_rate_limit: 'Too many requests. Please wait before trying again.',
  user_not_found: 'No account found for that number.',
  email_address_invalid: 'That email address is not valid.',
  phone_number_invalid: 'That phone number is not valid.',
  signup_disabled: 'New sign-ups are currently unavailable.',
  weak_password: 'Password is too weak. Please choose a stronger one.',
};

/** Generic fallback for any error we cannot identify. */
const GENERIC_FALLBACK = 'Something went wrong. Please try again.';

/**
 * Safely extract a user-facing message from any thrown value. Always
 * returns a non-empty string. Never throws.
 *
 * Resolution order:
 *   1. If the value has a recognized Supabase auth `code`, use the mapped
 *      friendly message.
 *   2. Else if it is an `Error` instance with a non-empty message, use
 *      `error.message`.
 *   3. Else fall back to a generic message.
 *
 * Step 2 will leak the raw upstream message verbatim. That is the right
 * default for unknown errors — better to show "Failed to fetch" than to
 * silently hide every uncategorized failure behind "Something went wrong."
 * If you want a fully sanitized fallback (e.g. for end users in a
 * production-only build), use `getErrorMessageStrict()` instead.
 */
export function getErrorMessage(error: unknown): string {
  if (error == null) return GENERIC_FALLBACK;

  // Supabase auth code (and Postgres ERRCODE — same shape).
  const code = (error as { code?: unknown }).code;
  if (typeof code === 'string' && code in AUTH_CODE_MESSAGES) {
    return AUTH_CODE_MESSAGES[code]!;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return GENERIC_FALLBACK;
}

/**
 * Same as `getErrorMessage()` but never returns the raw upstream message.
 * Unrecognized errors fall through to the generic fallback. Use this in
 * contexts where leaking internal error text is unacceptable (e.g. when
 * the message will be displayed verbatim and you cannot risk a developer
 * string reaching the user).
 *
 * Currently unused — kept for future production-mode call sites.
 */
export function getErrorMessageStrict(error: unknown): string {
  if (error == null) return GENERIC_FALLBACK;
  const code = (error as { code?: unknown }).code;
  if (typeof code === 'string' && code in AUTH_CODE_MESSAGES) {
    return AUTH_CODE_MESSAGES[code]!;
  }
  return GENERIC_FALLBACK;
}
