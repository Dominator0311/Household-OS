import { supabase } from '~/lib/supabase';
import type { ServiceProvider } from '~/types/models';

export async function getServiceProviders(): Promise<ServiceProvider[]> {
  const { data, error } = await supabase
    .from('service_providers')
    .select('*')
    .order('category', { ascending: true })
    .order('name', { ascending: true })
    .limit(200);
  if (error) throw error;
  // `data ?? []` — see services/vehicles.ts for the Tier 3 H8 rationale.
  // serviceDirectory.ts was also missed in the Session B sweep.
  return (data ?? []) as ServiceProvider[];
}
