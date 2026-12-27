import { createSummary } from '@/features/birthdays/utils/page-helpers';
import type {
  ActivityEvent,
  BirthdayPage,
  BirthdayPageSummary,
  BirthdayStatus,
  CreateBirthdayPageInput,
  PublicBirthdayPage,
  UpdateBirthdayPageInput,
} from '@/features/birthdays/model/types';
import { AppError } from '@/shared/lib/errors';
import { createId } from '@/shared/lib/id';
import type { BirthdayRepository, NewActivityEvent } from '../contracts/repositories';
import { mutateDb, readDb, requireOwnedPage, writeDb } from './db';

function withoutOwner(page: BirthdayPage): PublicBirthdayPage {
  const { ownerId: _ownerId, ...publicPage } = page;
  return publicPage;
}

/**
 * Local-demo implementation of BirthdayRepository. All reads/writes go through
 * localStorage and enforce owner scoping, mirroring the production RLS rules.
 */
export class MockBirthdayRepository implements BirthdayRepository {
  async list(ownerId: string): Promise<BirthdayPageSummary[]> {
    return readDb()
      .pages.filter((page) => page.ownerId === ownerId)
      .map(createSummary)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getById(ownerId: string, id: string): Promise<BirthdayPage | null> {
    const db = readDb();
    return db.pages.find((page) => page.id === id && page.ownerId === ownerId) ?? null;
  }

  async create(ownerId: string, input: CreateBirthdayPageInput): Promise<BirthdayPage> {
    return mutateDb((db) => {
      if (db.pages.some((page) => page.id === input.id)) {
        throw new AppError('CONFLICT', 'A birthday page with that id already exists.');
      }
      const now = new Date().toISOString();
      const page: BirthdayPage = {
        id: input.id,
        ownerId,
        title: input.title,
        recipientName: input.recipientName,
        relationship: input.relationship,
        birthdayDate: input.birthdayDate,
        shareToken: input.shareToken,
        status: 'draft',
        theme: input.theme,
        settings: input.settings,
        sections: input.sections,
        media: input.media,
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      db.pages.push(page);
      return page;
    });
  }

  async update(ownerId: string, id: string, patch: UpdateBirthdayPageInput): Promise<BirthdayPage> {
    return mutateDb((db) => {
      const page = requireOwnedPage(db, ownerId, id);
      if (patch.title !== undefined) page.title = patch.title;
      if (patch.recipientName !== undefined) page.recipientName = patch.recipientName;
      if (patch.relationship !== undefined) page.relationship = patch.relationship;
      if (patch.birthdayDate !== undefined) page.birthdayDate = patch.birthdayDate;
      if (patch.theme !== undefined) page.theme = patch.theme;
      if (patch.settings !== undefined) page.settings = patch.settings;
      if (patch.sections !== undefined) page.sections = patch.sections;
      page.updatedAt = new Date().toISOString();
      return page;
    });
  }

  async delete(ownerId: string, id: string): Promise<void> {
    mutateDb((db) => {
      const index = db.pages.findIndex((page) => page.id === id && page.ownerId === ownerId);
      if (index === -1) throw new AppError('NOT_FOUND', 'We couldn’t find that birthday page.');
      db.pages.splice(index, 1);
      for (const activity of db.activities) {
        if (activity.birthdayPageId === id) activity.birthdayPageId = null;
      }
    });
  }

  async setStatus(ownerId: string, id: string, status: BirthdayStatus): Promise<BirthdayPage> {
    return mutateDb((db) => {
      const page = requireOwnedPage(db, ownerId, id);
      page.status = status;
      page.publishedAt = status === 'published' ? new Date().toISOString() : null;
      page.updatedAt = new Date().toISOString();
      return page;
    });
  }

  async getPublicByShareToken(token: string): Promise<PublicBirthdayPage | null> {
    const db = readDb();
    const page = db.pages.find(
      (candidate) => candidate.shareToken === token && candidate.status === 'published',
    );
    return page ? withoutOwner(page) : null;
  }

  async clearMediaReferences(ownerId: string, pageId: string, mediaId: string): Promise<void> {
    mutateDb((db) => {
      const page = requireOwnedPage(db, ownerId, pageId);
      if (page.settings.voiceMediaId === mediaId) page.settings.voiceMediaId = null;
      if (page.settings.musicMediaId === mediaId) {
        page.settings.musicMediaId = null;
        page.settings.musicTitle = null;
      }
      page.updatedAt = new Date().toISOString();
    });
  }

  async listActivities(ownerId: string): Promise<ActivityEvent[]> {
    return readDb()
      .activities.filter((event) => event.ownerId === ownerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30);
  }

  async recordActivity(event: NewActivityEvent): Promise<void> {
    const db = readDb();
    db.activities.push({
      id: createId(),
      ownerId: event.ownerId,
      birthdayPageId: event.birthdayPageId,
      type: event.type,
      message: event.message,
      createdAt: new Date().toISOString(),
    });
    // Keep local activity bounded.
    const others = db.activities.filter((item) => item.ownerId !== event.ownerId);
    const mine = db.activities
      .filter((item) => item.ownerId === event.ownerId)
      .slice(-100);
    db.activities = [...others, ...mine];
    writeDb(db);
  }
}
