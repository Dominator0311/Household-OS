import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { mapRpcError, logError } from '../_shared/util.ts';

// CORS: Wildcard is acceptable — called from React Native via Supabase SDK, not browsers.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No auth token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // USER-scoped client: anon key + forwarded JWT. Identity flows through
    // auth.uid() inside rpc_cancel_order — no hand-rolled membership checks.
    // See supabase/config.toml for the Edge Function identity pattern.
    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false },
      }
    );

    // No getUser() — gateway already verified the JWT, rpc_cancel_order
    // re-verifies via auth.uid() with NULL-check tripwire. See place-order
    // for full rationale.

    const { orderId } = await req.json();
    if (!orderId || typeof orderId !== 'string') {
      return new Response(JSON.stringify({ error: 'orderId required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: result, error: rpcError } = await supabaseUser.rpc('rpc_cancel_order', {
      p_order_id: orderId,
    });

    if (rpcError) {
      // Log real error server-side, return generic message to client.
      // Closes Security CRIT-1 / Database HIGH-04 / HIGH-05.
      logError('cancel-order rpc', rpcError);
      const mapped = mapRpcError(rpcError as { code?: string; message?: string });
      return new Response(JSON.stringify({ error: mapped.message }), {
        status: mapped.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true, orderId: result?.order_id ?? orderId }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    logError('cancel-order', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
