import { supabase } from '~/lib/supabase';
import type { Expense, ExpensePhoto } from '~/types/models';

export type ExpenseWithPhotos = Expense & { expense_photos?: ExpensePhoto[] };

/**
 * Generate a short-lived signed URL for an expense receipt photo.
 *
 * The `expense-photos` bucket is private (`public = false`) — see
 * supabase/migrations/016_storage_buckets.sql. The previous implementation
 * called `getPublicUrl`, which produces a URL of the form
 * `/storage/v1/object/public/expense-photos/...`. The Supabase storage
 * proxy rejects that URL on private buckets with HTTP 400/403, so receipt
 * photos silently failed to load. Closes Database CRIT-03 / Security HIGH-1.
 *
 * One-hour TTL is appropriate for a single viewing session. Consumers
 * (currently `<SignedExpensePhoto>`) should re-fetch on remount.
 */
export async function getExpensePhotoSignedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from('expense-photos')
    .createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function getExpenses(householdId: string): Promise<ExpenseWithPhotos[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*, expense_photos(*)')
    .eq('household_id', householdId)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []) as ExpenseWithPhotos[];
}

export async function createExpense(expense: Omit<Expense, 'id' | 'created_at' | 'updated_at'>): Promise<Expense> {
  const { data, error } = await supabase.from('expenses').insert(expense).select().single();
  if (error) throw error;
  if (!data) throw new Error('Failed to create expense');
  return data;
}

export async function updateExpense(expenseId: string, userId: string, updates: Partial<Expense>): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .update(updates)
    .eq('id', expenseId)
    .eq('created_by', userId)
    .select()
    .single();
  if (error) throw error;
  if (!data) throw new Error('Expense not found');
  return data;
}

export async function deleteExpense(expenseId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', expenseId)
    .eq('created_by', userId);
  if (error) throw error;
}

export async function uploadExpensePhoto(householdId: string, expenseId: string, uri: string): Promise<ExpensePhoto> {
  // Validate URI is a local file — prevent SSRF via remote URLs
  if (!uri.startsWith('file://') && !uri.startsWith('content://') && !uri.startsWith('ph://')) {
    throw new Error('Invalid photo URI: only local files are accepted');
  }

  const fileName = `${householdId}/${expenseId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;

  let blob: Blob;
  try {
    const response = await fetch(uri);
    blob = await response.blob();
  } catch {
    throw new Error('Failed to read photo file');
  }

  const { error: uploadError } = await supabase.storage
    .from('expense-photos')
    .upload(fileName, blob, { contentType: 'image/jpeg' });

  if (uploadError) throw uploadError;

  const { data, error } = await supabase.from('expense_photos').insert({
    expense_id: expenseId,
    storage_path: fileName,
    photo_type: 'receipt',
  }).select().single();
  if (error) throw error;
  if (!data) throw new Error('Failed to record photo');
  return data;
}
