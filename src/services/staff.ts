import { supabase } from '~/lib/supabase';
import { StaffMember } from '~/types/models';

export async function getStaff(householdId: string): Promise<StaffMember[]> {
  const { data, error } = await supabase
    .from('staff_members')
    .select('*')
    .eq('household_id', householdId)
    .eq('is_active', true)
    .order('name')
    .limit(100);
  if (error) throw error;
  // `data ?? []` — see services/vehicles.ts for the Tier 3 H8 rationale.
  // staff.ts was also missed in the Session B sweep.
  return (data ?? []) as StaffMember[];
}

export async function createStaffMember(staff: Omit<StaffMember, 'id' | 'created_at' | 'updated_at'>): Promise<StaffMember> {
  const { data, error } = await supabase.from('staff_members').insert(staff).select().single();
  if (error) throw error;
  return data;
}

export async function updateStaffMember(staffId: string, updates: Partial<StaffMember>): Promise<StaffMember> {
  const { data, error } = await supabase.from('staff_members').update(updates).eq('id', staffId).select().single();
  if (error) throw error;
  return data;
}

export async function deleteStaffMember(staffId: string): Promise<void> {
  const { error } = await supabase.from('staff_members').update({ is_active: false }).eq('id', staffId);
  if (error) throw error;
}
