import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { logError } from '../_shared/util.ts';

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
    // Environment guard — only allow seeding in development
    // Fail CLOSED: if ENVIRONMENT is unset, block access (don't default to 'development')
    const environment = Deno.env.get('ENVIRONMENT');
    if (environment !== 'development') {
      return new Response(JSON.stringify({ error: 'Seed not available in this environment' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No auth token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify the auth token is valid
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid auth token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { householdId } = await req.json();

    if (!householdId) {
      return new Response(JSON.stringify({ error: 'householdId required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify the user is a member of this household
    const { count } = await supabaseAdmin
      .from('household_memberships')
      .select('id', { count: 'exact', head: true })
      .eq('household_id', householdId)
      .eq('profile_id', user.id)
      .eq('status', 'active');

    if (!count || count === 0) {
      return new Response(JSON.stringify({ error: 'Not a member of this household' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Vendors are now global (managed via Supabase Dashboard), not seeded per-household.

    // Idempotency check — don't seed again if household already has staff
    const { count: staffCount } = await supabaseAdmin
      .from('staff_members')
      .select('id', { count: 'exact', head: true })
      .eq('household_id', householdId);

    if (staffCount && staffCount > 0) {
      return new Response(JSON.stringify({ success: true, message: 'Household already seeded' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Seed staff
    await supabaseAdmin.from('staff_members').insert([
      { household_id: householdId, name: 'Sunita', role: 'maid', phone: '+919876543220', salary_label: '₹12,000/mo', icon: '👩' },
      { household_id: householdId, name: 'Raju', role: 'driver', phone: '+919876543221', salary_label: '₹18,000/mo', icon: '👨' },
    ]);

    // Seed vehicles
    await supabaseAdmin.from('vehicles').insert([
      { household_id: householdId, name: 'Honda City', registration: 'UP-16 AB 1234', vehicle_type: 'car', fuel_type: 'petrol', icon: '🚗' },
      { household_id: householdId, name: 'Activa', registration: 'UP-16 CD 5678', vehicle_type: 'scooter', fuel_type: 'petrol', icon: '🛵' },
    ]);

    // Service providers are global (not household-scoped) — seeded via Dashboard/SQL

    return new Response(JSON.stringify({
      success: true,
      seeded: {
        staff: 2,
        vehicles: 2,
      },
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    logError('seed-household', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
