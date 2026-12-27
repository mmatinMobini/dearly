import { env, type BackendMode } from '@/shared/lib/env';
import type { Backend } from './contracts/backend';
import { MockAuthGateway } from './mock/mock-auth-gateway';
import { MockBirthdayRepository } from './mock/mock-birthday-repository';
import { MockMediaRepository } from './mock/mock-media-repository';
import { MockMediaStorage } from './mock/mock-storage';
import { createServices, type AppServices } from './services';
import { createSupabaseBackend } from './supabase/supabase-backend';

function createMockBackend(): Backend {
  const storage = new MockMediaStorage();
  return {
    mode: 'mock',
    auth: new MockAuthGateway(storage),
    birthdayRepository: new MockBirthdayRepository(),
    mediaRepository: new MockMediaRepository(),
    storage,
  };
}

function createBackend(): Backend {
  if (env.backendMode === 'supabase') {
    return createSupabaseBackend(env.supabaseUrl, env.supabaseAnonKey);
  }
  return createMockBackend();
}

const backend = createBackend();
const services = createServices(backend);

export const backendMode: BackendMode = backend.mode;
export const isDemoMode = backend.mode === 'mock';

/** Application services — the only data entry point for feature hooks. */
export function getServices(): AppServices {
  return services;
}

/** Exposed for integration-style tests that need direct backend access. */
export function getBackend(): Backend {
  return backend;
}
