import type { Backend } from '../contracts/backend';
import { createSupabaseClient } from './client';
import { SupabaseAuthGateway } from './supabase-auth-gateway';
import { SupabaseBirthdayRepository } from './supabase-birthday-repository';
import { SupabaseMediaRepository } from './supabase-media-repository';
import { SupabaseMediaStorage } from './supabase-storage';

export function createSupabaseBackend(url: string, anonKey: string): Backend {
  const client = createSupabaseClient(url, anonKey);
  return {
    mode: 'supabase',
    auth: new SupabaseAuthGateway(client),
    birthdayRepository: new SupabaseBirthdayRepository(client),
    mediaRepository: new SupabaseMediaRepository(client),
    storage: new SupabaseMediaStorage(client),
  };
}
