import { supabase } from '~/lib/supabase';
import type { Household, HouseholdMembership } from '~/types/models';

export type HouseholdMemberWithProfile = {
  id: string;
  household_id: string;
  profile_id: string;
  role: string;
  status: string;
  profile: {
    id: string;
    full_name: string;
    phone: string;
    avatar_url: string | null;
  };
};

export async function setupHousehold(params: {
  fullName: string;
  phone: string;
  householdName: string;
  address: string;
  city: string;
}): Promise<{ household_id: string; profile_id: string }> {
  // RPC uses auth.uid() internally — no user ID passed from client (prevents impersonation)
  const { data, error } = await supabase.rpc('rpc_setup_household', {
    p_full_name: params.fullName,
    p_phone: params.phone,
    p_household_name: params.householdName,
    p_address: params.address,
    p_city: params.city,
  });
  if (error) throw error;
  return data;
}

export async function getHouseholdMemberships(profileId: string): Promise<(HouseholdMembership & { households: Household })[]> {
  const { data, error } = await supabase
    .from('household_memberships')
    .select('*, households(*)')
    .eq('profile_id', profileId)
    .eq('status', 'active')
    .limit(20);
  if (error) throw error;
  return (data ?? []) as (HouseholdMembership & { households: Household })[];
}

export async function getHousehold(householdId: string): Promise<Household> {
  const { data, error } = await supabase
    .from('households')
    .select('*')
    .eq('id', householdId)
    .single();
  if (error) throw error;
  if (!data) throw new Error('Household not found');
  return data as Household;
}

export async function getHouseholdMembers(householdId: string): Promise<HouseholdMemberWithProfile[]> {
  const { data, error } = await supabase
    .from('household_memberships')
    .select('*, profile:profiles(*)')
    .eq('household_id', householdId)
    .eq('status', 'active')
    .limit(50);
  if (error) throw error;
  return (data ?? []) as HouseholdMemberWithProfile[];
}
