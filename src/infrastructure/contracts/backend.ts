import type { BackendMode } from '@/shared/lib/env';
import type { AuthGateway } from './auth-gateway';
import type { BirthdayRepository, MediaRepository, MediaStorage } from './repositories';

export interface Backend {
  mode: BackendMode;
  auth: AuthGateway;
  birthdayRepository: BirthdayRepository;
  mediaRepository: MediaRepository;
  storage: MediaStorage;
}
