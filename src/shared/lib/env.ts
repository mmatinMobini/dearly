export type BackendMode = 'supabase' | 'mock';

interface EnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  backendMode: BackendMode;
  appName: string;
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('http'),
);

export const env: EnvConfig = {
  supabaseUrl,
  supabaseAnonKey,
  backendMode: isSupabaseConfigured ? 'supabase' : 'mock',
  appName: 'Dearly',
};
