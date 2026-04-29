import { supabase } from '~/lib/supabase';
import type { Habit, HabitCompletion } from '~/types/models';

export async function getHabits(userId: string): Promise<Habit[]> {
  const { data, error } = await supabase
    .from('habits')
    .select('*')
    .eq('created_by', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Habit[];
}

export async function createHabit(
  habit: Omit<Habit, 'id' | 'created_at' | 'updated_at'>,
): Promise<Habit> {
  const { data, error } = await supabase
    .from('habits')
    .insert(habit)
    .select()
    .single();
  if (error) throw error;
  if (!data) throw new Error('Failed to create habit');
  return data;
}

export async function updateHabit(
  habitId: string,
  userId: string,
  updates: Partial<Habit>,
): Promise<Habit> {
  const { data, error } = await supabase
    .from('habits')
    .update(updates)
    .eq('id', habitId)
    .eq('created_by', userId)
    .select()
    .single();
  if (error) throw error;
  if (!data) throw new Error('Habit not found');
  return data;
}

export async function deleteHabit(
  habitId: string,
  userId: string,
): Promise<void> {
  const { error } = await supabase
    .from('habits')
    .delete()
    .eq('id', habitId)
    .eq('created_by', userId);
  if (error) throw error;
}

export async function getCompletions(
  userId: string,
  from: string,
  to: string,
): Promise<HabitCompletion[]> {
  const { data, error } = await supabase
    .from('habit_completions')
    .select('*')
    .eq('created_by', userId)
    .gte('completed_date', from)
    .lte('completed_date', to)
    .order('completed_date', { ascending: true });
  if (error) throw error;
  return (data ?? []) as HabitCompletion[];
}

export async function toggleCompletion(
  habitId: string,
  date: string,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('rpc_toggle_habit_completion', {
    p_habit_id: habitId,
    p_date: date,
  });
  if (error) throw error;
  return data as boolean;
}
