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
    // Verify auth
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No auth token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // USER-SCOPED client: anon key + forwarded user JWT.
    // Used for any operation that needs identity (auth.uid, RLS-as-user,
    // user-scoped RPCs). The forwarded Authorization header sets
    // request.jwt.claims so auth.uid() resolves correctly inside RPCs,
    // including SECURITY DEFINER ones. See supabase/config.toml for the
    // Edge Function identity pattern.
    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false },
      }
    );

    // Note: we deliberately do NOT call supabaseUser.auth.getUser() here.
    // The Supabase platform gateway already verifies the JWT before this
    // function runs (verify_jwt = true by default), and rpc_place_order
    // re-verifies via auth.uid() with a hard NULL-check tripwire (errcode
    // 28000). A third check via getUser() is redundant, costs a network
    // round-trip, and is brittle against ES256 asymmetric JWTs in some
    // supabase-js versions. Identity = auth.uid() inside the database.

    // ADMIN client: service_role. Used ONLY for backend-only tables
    // (vendor_action_tokens, order_events) and external side-effects (Twilio).
    // Never use this for user-scoped RPCs — auth.uid() will be NULL.
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    );

    const { vendorId, items, deliveryNotes, householdId, idempotencyKey } = await req.json();

    // Validate inputs
    if (!vendorId || !householdId || !idempotencyKey ||
        typeof vendorId !== 'string' || typeof householdId !== 'string' ||
        !Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid request parameters' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Validate delivery notes length
    if (deliveryNotes && typeof deliveryNotes === 'string' && deliveryNotes.length > 500) {
      return new Response(JSON.stringify({ error: 'Delivery notes too long (max 500 characters)' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Call RPC via the USER-scoped client so auth.uid() resolves to the
    // verified caller inside the SECURITY DEFINER function. The function
    // hard-fails with '28000' if it ever sees a NULL caller.
    const { data: orderResult, error: rpcError } = await supabaseUser.rpc('rpc_place_order', {
      p_household_id: householdId,
      p_vendor_id: vendorId,
      p_items: items,
      p_delivery_notes: deliveryNotes,
      p_idempotency_key: idempotencyKey,
    });

    if (rpcError) {
      // Log the real error server-side (with code, no payload). The client
      // gets a generic message — never the raw RPC exception text. Closes
      // Security CRIT-1 / Database HIGH-05.
      logError('place-order rpc', rpcError);
      const mapped = mapRpcError(rpcError as { code?: string; message?: string });
      return new Response(JSON.stringify({ error: mapped.message }), {
        status: mapped.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get vendor phone for notification (vendors is readable by any
    // authenticated user since migration 028 — least-authority lookup).
    const { data: vendor } = await supabaseUser
      .from('vendors')
      .select('phone, whatsapp_phone, name')
      .eq('id', vendorId)
      .single();

    const vendorPhone = vendor?.whatsapp_phone || vendor?.phone;

    if (vendorPhone) {
      try {
        // Send SMS via Twilio
        const twilioSid = Deno.env.get('TWILIO_ACCOUNT_SID');
        const twilioAuth = Deno.env.get('TWILIO_AUTH_TOKEN');
        const twilioPhone = Deno.env.get('TWILIO_PHONE_NUMBER');

        const baseUrl = Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.functions.supabase.co');

        // Read tokens from DB (RPC no longer returns them)
        const { data: tokenRows } = await supabaseAdmin
          .from('vendor_action_tokens')
          .select('action, token')
          .eq('order_id', orderResult.order_id);
        const tokens = tokenRows || [];

        // Sanitize item names before SMS interpolation. The RPC validates
        // that names are non-empty, but it does NOT strip control chars.
        // A malicious item name with embedded newlines could otherwise
        // inject fake "tap to update" links into the SMS body that the
        // vendor sees. Strip CR/LF/tab/other control chars and clamp
        // length to 80 chars per item.
        const sanitizeForSms = (raw: unknown): string => {
          if (typeof raw !== 'string') return '';
          const stripped = raw.replace(/[\r\n\t\u0000-\u001F\u007F]/g, ' ').trim();
          return stripped.length > 80 ? `${stripped.slice(0, 77)}…` : stripped;
        };

        // Build line items from the RPC's authoritative response, NOT from
        // the client-supplied request body. The RPC returns each item with
        // its DB-validated `db_price`, so the SMS the vendor receives always
        // matches the prices stored in order_items. Closes Database MED-10.
        const orderItems: Array<{
          name?: string;
          quantity?: number | string;
          db_price?: number | string;
        }> = Array.isArray(orderResult.items) ? orderResult.items : [];

        const itemLines = orderItems.map((item) => {
          const qty = Number(item.quantity ?? 0);
          const price = Number(item.db_price ?? 0);
          const lineTotal = (qty * price).toFixed(0);
          return `• ${sanitizeForSms(item.name)} × ${qty} — ₹${lineTotal}`;
        }).join('\n');

        const message = [
          `📦 New Order #${orderResult.order_id.slice(0, 8)}`,
          '',
          `🛒 Items:`,
          itemLines,
          '',
          deliveryNotes ? `📝 Notes: ${sanitizeForSms(deliveryNotes).slice(0, 200)}\n` : '',
          `Total: ₹${orderResult.total_amount}`,
          '',
          `👇 Tap to update status:`,
          ...tokens.map((t: any) => {
            const labels: Record<string, string> = {
              accept: '✅ Accept Order',
              out_for_delivery: '🚚 Out for Delivery',
              delivered: '📦 Mark Delivered',
            };
            return `${labels[t.action]}: ${baseUrl}/vendor-action?token=${t.token}`;
          }),
        ].join('\n');

        const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
        const twilioResponse = await fetch(twilioUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${btoa(`${twilioSid}:${twilioAuth}`)}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            To: vendorPhone,
            From: twilioPhone!,
            Body: message,
          }),
        });

        const twilioResult = await twilioResponse.json();

        // Log notification result
        await supabaseAdmin.from('order_events').insert({
          order_id: orderResult.order_id,
          event_type: twilioResponse.ok ? 'vendor_notification_sent' : 'vendor_notification_failed',
          metadata: { channel: 'sms', message_sid: twilioResult.sid || null },
        });
      } catch (notifError) {
        // Notification failure does NOT roll back order
        await supabaseAdmin.from('order_events').insert({
          order_id: orderResult.order_id,
          event_type: 'vendor_notification_failed',
          metadata: { error: 'notification_failed' },
        });
      }
    }

    return new Response(JSON.stringify({
      orderId: orderResult.order_id,
      totalAmount: orderResult.total_amount,
      status: orderResult.status,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    logError('place-order', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
