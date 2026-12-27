import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type DearlySupabaseClient = SupabaseClient;

export function createSupabaseClient(url: string, anonKey: string): DearlySupabaseClient {
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  });
}
