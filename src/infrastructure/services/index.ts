import type { Backend } from '../contracts/backend';
import { BirthdayService } from './birthday-service';
import { MediaService } from './media-service';

export interface AppServices {
  mode: Backend['mode'];
  auth: Backend['auth'];
  birthdays: BirthdayService;
  media: MediaService;
}

export function createServices(backend: Backend): AppServices {
  return {
    mode: backend.mode,
    auth: backend.auth,
    birthdays: new BirthdayService(backend),
    media: new MediaService(backend),
  };
}
