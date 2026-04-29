import { supabase } from '~/lib/supabase';
import { Task } from '~/types/models';

export async function getTasks(userId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('created_by', userId)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    subtasks: Array.isArray(row.subtasks) ? row.subtasks : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
  })) as Task[];
}

export async function createTask(task: Omit<Task, 'id' | 'created_at' | 'updated_at' | 'completed_at'>): Promise<Task> {
  const { data, error } = await supabase.from('tasks').insert(task).select().single();
  if (error) throw error;
  if (!data) throw new Error('Failed to create task');
  return data;
}

export async function updateTask(taskId: string, userId: string, updates: Partial<Task>): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', taskId)
    .eq('created_by', userId)
    .select()
    .single();
  if (error) throw error;
  if (!data) throw new Error('Task not found');
  return data;
}

export async function deleteTask(taskId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
    .eq('created_by', userId);
  if (error) throw error;
}
