import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { escapeHtml, logError } from '../_shared/util.ts';

// Token format: 64 hex chars from encode(gen_random_bytes(32), 'hex').
// Validated client-side (here) AND at the database layer via the
// chk_token_format CHECK constraint added in migration 038. Defense in depth.
const TOKEN_PATTERN = /^[0-9a-f]{64}$/;

// Simple in-memory rate limiter. Note: this resets on cold start and is
// per-instance, so it does not protect against distributed attacks. The
// real defense is the 256-bit token entropy + the single-use constraint
// on vendor_action_tokens. See docs/audit-2026-04-07.md Tier 5 for the
// rationale on why we keep this as defense-in-depth rather than upgrading.
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60000 });
    return false;
  }
  entry.count++;
  return entry.count > 10;
}

// All values interpolated into the HTML template are escaped via escapeHtml.
// Today the only call sites pass known-safe literals, but a future code path
// that introduces a tainted value would silently become an XSS vector
// without this. Closes Security HIGH-2.
function renderHtml(title: string, message: string, success: boolean): string {
  const color = success ? '#4E7A66' : '#A54D4D';
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{font-family:-apple-system,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#F7F9FC;}
.card{background:#fff;border-radius:16px;padding:32px;max-width:400px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.08);}
h1{color:${color};font-size:20px;}p{color:#566070;font-size:15px;}</style>
</head><body><div class="card"><h1>${safeTitle}</h1><p>${safeMessage}</p></div></body></html>`;
}

serve(async (req) => {
  const url = new URL(req.url);
  const token = url.searchParams.get('token');

  if (!token) {
    return new Response(renderHtml('Invalid Link', 'No token provided.', false), {
      status: 400,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  // Reject malformed tokens before they reach the RPC. The DB-level
  // chk_token_format CHECK constraint (migration 038) is the authoritative
  // guard, but rejecting here saves a round-trip and a generic "invalid"
  // error for trivially-malformed input. Closes Database HIGH-07 client side.
  if (!TOKEN_PATTERN.test(token)) {
    return new Response(renderHtml('Invalid Link', 'Token format is not recognised.', false), {
      status: 400,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  // Rate limiting
  const ip = req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown';
  if (isRateLimited(ip)) {
    return new Response(renderHtml('Too Many Requests', 'Please wait a moment and try again.', false), {
      status: 429,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data, error } = await supabaseAdmin.rpc('rpc_vendor_action', { p_token: token });

    if (error) {
      logError('vendor-action rpc', error);
      return new Response(renderHtml('Error', 'Something went wrong. Please try again.', false), {
        status: 500,
        headers: { 'Content-Type': 'text/html' },
      });
    }

    if (data.result === 'success') {
      const statusLabels: Record<string, string> = {
        accepted: 'Accepted ✅',
        out_for_delivery: 'Out for Delivery 🚚',
        delivered: 'Delivered 📦',
      };
      return new Response(
        renderHtml('Success', `Order marked as ${statusLabels[data.new_status] || data.new_status}`, true),
        { headers: { 'Content-Type': 'text/html' } }
      );
    }

    // Generic error for all failure types (security: no info leakage)
    return new Response(
      renderHtml('Link Not Valid', 'This link is no longer valid. It may have expired or already been used.', false),
      { status: 400, headers: { 'Content-Type': 'text/html' } }
    );
  } catch (error) {
    logError('vendor-action', error);
    return new Response(renderHtml('Error', 'Something went wrong.', false), {
      status: 500,
      headers: { 'Content-Type': 'text/html' },
    });
  }
});
