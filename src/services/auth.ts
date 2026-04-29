import { supabase } from '~/lib/supabase';
import type { AuthOtpResponse, AuthResponse, Session } from '@supabase/supabase-js';

export async function signInWithOtp(phone: string): Promise<AuthOtpResponse['data']> {
  const { data, error } = await supabase.auth.signInWithOtp({ phone });
  if (error) throw error;
  return data;
}

export async function verifyOtp(phone: string, token: string): Promise<AuthResponse['data']> {
  const { data, error } = await supabase.auth.verifyOtp({ phone, token, type: 'sms' });
  if (error) throw error;
  return data;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession(): Promise<{ session: Session | null }> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data;
}
