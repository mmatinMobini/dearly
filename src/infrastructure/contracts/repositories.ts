import type {
  ActivityEvent,
  BirthdayPage,
  BirthdayPageSummary,
  BirthdayStatus,
  CreateBirthdayPageInput,
  CreateMediaInput,
  MediaAsset,
  PublicBirthdayPage,
  UpdateBirthdayPageInput,
  UpdateMediaInput,
} from '@/features/birthdays/model/types';

export interface NewActivityEvent {
  ownerId: string;
  birthdayPageId: string | null;
  type: ActivityEvent['type'];
  message: string;
}

export interface BirthdayRepository {
  list(ownerId: string): Promise<BirthdayPageSummary[]>;
  getById(ownerId: string, id: string): Promise<BirthdayPage | null>;
  create(ownerId: string, input: CreateBirthdayPageInput): Promise<BirthdayPage>;
  update(ownerId: string, id: string, patch: UpdateBirthdayPageInput): Promise<BirthdayPage>;
  delete(ownerId: string, id: string): Promise<void>;
  setStatus(ownerId: string, id: string, status: BirthdayStatus): Promise<BirthdayPage>;
  getPublicByShareToken(token: string): Promise<PublicBirthdayPage | null>;
  clearMediaReferences(ownerId: string, pageId: string, mediaId: string): Promise<void>;
  listActivities(ownerId: string): Promise<ActivityEvent[]>;
  recordActivity(event: NewActivityEvent): Promise<void>;
}

export interface MediaRepository {
  listByOwner(ownerId: string): Promise<MediaAsset[]>;
  getById(ownerId: string, id: string): Promise<MediaAsset | null>;
  create(ownerId: string, input: CreateMediaInput): Promise<MediaAsset>;
  update(ownerId: string, id: string, patch: UpdateMediaInput): Promise<MediaAsset>;
  delete(ownerId: string, id: string): Promise<MediaAsset>;
  reorder(ownerId: string, pageId: string, orderedIds: string[]): Promise<void>;
}

/** Object storage port. URLs are always short-lived signed (or local object) URLs. */
export interface MediaStorage {
  put(path: string, file: Blob, contentType?: string): Promise<void>;
  copy(fromPath: string, toPath: string): Promise<void>;
  remove(paths: string[]): Promise<void>;
  /** Map storage path -> signed URL. Missing/failed paths are omitted. */
  resolveUrls(paths: string[]): Promise<Record<string, string>>;
}
