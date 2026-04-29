import { supabase } from '~/lib/supabase';
import { Vehicle } from '~/types/models';

export async function getVehicles(householdId: string): Promise<Vehicle[]> {
  const { data, error } = await supabase
    .from('vehicles')
    .select('*')
    .eq('household_id', householdId)
    .order('name')
    .limit(50);
  if (error) throw error;
  // `data ?? []` — belt-and-braces against a null result on an empty table.
  // Matches the Tier 3 Session B H8 cleanup pattern used in orders.ts,
  // expenses.ts, vendors.ts, tasks.ts, households.ts. This file was missed
  // in that sweep; restoring consistency here.
  return (data ?? []) as Vehicle[];
}

export async function createVehicle(vehicle: Omit<Vehicle, 'id' | 'created_at'>): Promise<Vehicle> {
  const { data, error } = await supabase.from('vehicles').insert(vehicle).select().single();
  if (error) throw error;
  return data;
}

export async function updateVehicle(vehicleId: string, updates: Partial<Vehicle>): Promise<Vehicle> {
  const { data, error } = await supabase.from('vehicles').update(updates).eq('id', vehicleId).select().single();
  if (error) throw error;
  return data;
}

export async function deleteVehicle(vehicleId: string): Promise<void> {
  const { error } = await supabase.from('vehicles').delete().eq('id', vehicleId);
  if (error) throw error;
}
