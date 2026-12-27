import {
  createDefaultSections,
  DEFAULT_SETTINGS,
  sortSections,
} from '@/features/birthdays/model/defaults';
import { sanitizeSection } from '@/features/birthdays/model/section-schemas';
import type {
  ActivityEvent,
  BirthdayPage,
  BirthdayPageSummary,
  BirthdayPageView,
  BirthdaySection,
  BirthdaySettings,
  BirthdayStatus,
  MediaAsset,
  PublicExperience,
  ResolvedMediaAsset,
} from '@/features/birthdays/model/types';
import { makeDefaultTitle } from '@/features/birthdays/schemas/birthday-schemas';
import {
  duplicateTitle,
  normalizeSettings,
  stripResolvedMedia,
} from '@/features/birthdays/utils/page-helpers';
import { cloneTheme, DEFAULT_THEME } from '@/features/themes/model/presets';
import type { ThemeConfig } from '@/features/themes/model/types';
import { AppError } from '@/shared/lib/errors';
import { createId } from '@/shared/lib/id';
import { generateShareToken, isValidShareToken } from '@/shared/utils/share-token';
import type { Backend } from '../contracts/backend';

export interface CreateDraftInput {
  recipientName: string;
  relationship?: string;
  title?: string;
  theme?: ThemeConfig;
}

export interface LibraryItem extends ResolvedMediaAsset {
  pageTitle: string;
  recipientName: string;
  pageStatus: BirthdayStatus;
}

interface ExperienceSource {
  page: {
    id: string;
    title: string;
    recipientName: string;
    birthdayDate: string | null;
    theme: ThemeConfig;
    settings: BirthdaySettings;
    publishedAt: string | null;
  };
  sections: BirthdaySection[];
  media: ResolvedMediaAsset[];
}

export class BirthdayService {
  constructor(private readonly backend: Backend) {}

  private get repo() {
    return this.backend.birthdayRepository;
  }

  private get mediaRepo() {
    return this.backend.mediaRepository;
  }

  private get storage() {
    return this.backend.storage;
  }

  async list(ownerId: string): Promise<BirthdayPageSummary[]> {
    return this.repo.list(ownerId);
  }

  async listActivities(ownerId: string): Promise<ActivityEvent[]> {
    return this.repo.listActivities(ownerId);
  }

  private async resolvePage(page: BirthdayPage): Promise<BirthdayPageView> {
    if (page.media.length === 0) return { ...page, media: [] };
    const urls = await this.storage.resolveUrls(page.media.map((asset) => asset.storagePath));
    return {
      ...page,
      media: page.media.map((asset) => ({
        ...asset,
        url: urls[asset.storagePath] ?? null,
      })),
    };
  }

  async getForEditing(ownerId: string, id: string): Promise<BirthdayPageView | null> {
    const page = await this.repo.getById(ownerId, id);
    if (!page) return null;
    return this.resolvePage(page);
  }

  async createDraft(ownerId: string, input: CreateDraftInput): Promise<BirthdayPageView> {
    const recipientName = input.recipientName.trim();
    if (!recipientName) throw new AppError('VALIDATION', 'Tell us who this birthday is for.');
    const id = createId();
    const title = (input.title?.trim() || makeDefaultTitle(recipientName)).slice(0, 120);
    const relationship = input.relationship?.trim() || null;
    const page = await this.repo.create(ownerId, {
      id,
      title,
      recipientName,
      relationship,
      birthdayDate: null,
      shareToken: generateShareToken(),
      theme: input.theme ? cloneTheme(input.theme) : cloneTheme(DEFAULT_THEME),
      settings: { ...DEFAULT_SETTINGS },
      sections: createDefaultSections(id, recipientName),
      media: [],
    });
    await this.safeRecord(ownerId, page.id, 'created', `Created “${title}”`);
    return this.resolvePage(page);
  }

  async saveDraft(ownerId: string, page: BirthdayPageView): Promise<BirthdayPageView> {
    const raw = stripResolvedMedia(page);
    const settings = normalizeSettings(raw.settings);
    const updated = await this.repo.update(ownerId, raw.id, {
      title: raw.title.trim().slice(0, 120) || raw.title,
      recipientName: raw.recipientName.trim().slice(0, 80) || raw.recipientName,
      relationship: raw.relationship?.trim() || null,
      birthdayDate: raw.birthdayDate,
      theme: raw.theme,
      settings,
      sections: sortSections(raw.sections).map(sanitizeSection),
    });
    return this.resolvePage(updated);
  }

  async publish(ownerId: string, id: string): Promise<BirthdayPageView> {
    return this.transition(ownerId, id, 'published', 'published', (p) => `Published “${p.title}”`);
  }

  async unpublish(ownerId: string, id: string): Promise<BirthdayPageView> {
    return this.transition(ownerId, id, 'draft', 'unpublished', (p) => `Moved “${p.title}” back to drafts`);
  }

  async archive(ownerId: string, id: string): Promise<BirthdayPageView> {
    return this.transition(ownerId, id, 'archived', 'archived', (p) => `Archived “${p.title}”`);
  }

  async restore(ownerId: string, id: string): Promise<BirthdayPageView> {
    return this.transition(ownerId, id, 'draft', 'restored', (p) => `Restored “${p.title}” to drafts`);
  }

  private async transition(
    ownerId: string,
    id: string,
    status: BirthdayStatus,
    type: ActivityEvent['type'],
    message: (page: BirthdayPage) => string,
  ): Promise<BirthdayPageView> {
    const updated = await this.repo.setStatus(ownerId, id, status);
    await this.safeRecord(ownerId, id, type, message(updated));
    return this.resolvePage(updated);
  }

  async duplicate(ownerId: string, id: string): Promise<BirthdayPageView> {
    const source = await this.repo.getById(ownerId, id);
    if (!source) throw new AppError('NOT_FOUND', 'We couldn’t find that birthday page.');

    const newPageId = createId();
    const idMap = new Map<string, string>();
    const mediaPlans = source.media.map((asset) => {
      const newId = createId();
      idMap.set(asset.id, newId);
      const dot = asset.storagePath.lastIndexOf('.');
      const extension = dot >= 0 ? asset.storagePath.slice(dot) : '';
      return { asset, newId, newPath: `${ownerId}/${newPageId}/${newId}${extension}` };
    });

    const copiedPaths: string[] = [];
    try {
      for (const plan of mediaPlans) {
        await this.storage.copy(plan.asset.storagePath, plan.newPath);
        copiedPaths.push(plan.newPath);
      }
    } catch (error) {
      await Promise.allSettled(copiedPaths.map((path) => this.storage.remove([path])));
      throw error;
    }

    const now = new Date().toISOString();
    const newSections = sortSections(source.sections).map((section, index) => ({
      ...section,
      id: createId(),
      pageId: newPageId,
      order: index,
      config: { ...section.config },
    })) as BirthdaySection[];

    const newMedia: MediaAsset[] = mediaPlans.map((plan) => ({
      ...plan.asset,
      id: plan.newId,
      pageId: newPageId,
      storagePath: plan.newPath,
      createdAt: now,
    }));

    const newSettings: BirthdaySettings = {
      ...source.settings,
      voiceMediaId: source.settings.voiceMediaId ? (idMap.get(source.settings.voiceMediaId) ?? null) : null,
      musicMediaId: source.settings.musicMediaId ? (idMap.get(source.settings.musicMediaId) ?? null) : null,
    };

    try {
      const created = await this.repo.create(ownerId, {
        id: newPageId,
        title: duplicateTitle(source.title),
        recipientName: source.recipientName,
        relationship: source.relationship,
        birthdayDate: source.birthdayDate,
        shareToken: generateShareToken(),
        theme: cloneTheme(source.theme),
        settings: newSettings,
        sections: newSections,
        media: [],
      });
      for (const asset of newMedia) {
        await this.mediaRepo.create(ownerId, {
          id: asset.id,
          pageId: asset.pageId,
          kind: asset.kind,
          storagePath: asset.storagePath,
          mimeType: asset.mimeType,
          fileName: asset.fileName,
          sizeBytes: asset.sizeBytes,
          width: asset.width,
          height: asset.height,
          durationSeconds: asset.durationSeconds,
          caption: asset.caption,
          order: asset.order,
        });
      }
      await this.safeRecord(ownerId, newPageId, 'duplicated', `Duplicated “${source.title}”`);
      return this.resolvePage({ ...created, media: newMedia });
    } catch (error) {
      await Promise.allSettled([
        this.repo.delete(ownerId, newPageId),
        ...copiedPaths.map((path) => this.storage.remove([path])),
      ]);
      throw error;
    }
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const page = await this.repo.getById(ownerId, id);
    if (!page) throw new AppError('NOT_FOUND', 'We couldn’t find that birthday page.');
    await this.repo.delete(ownerId, id);
    try {
      await this.storage.remove(page.media.map((asset) => asset.storagePath));
    } catch {
      // The page is gone from the creator's view; orphaned objects can be cleaned later.
    }
    await this.safeRecord(ownerId, null, 'deleted', `Deleted “${page.title}”`);
  }

  buildPreview(page: BirthdayPageView): PublicExperience {
    return this.toExperience({
      page: {
        id: page.id,
        title: page.title,
        recipientName: page.recipientName,
        birthdayDate: page.birthdayDate,
        theme: page.theme,
        settings: page.settings,
        publishedAt: page.publishedAt,
      },
      sections: page.sections,
      media: page.media,
    });
  }

  async getPublicExperience(token: string): Promise<PublicExperience | null> {
    if (!isValidShareToken(token)) return null;
    const page = await this.repo.getPublicByShareToken(token);
    if (!page) return null;
    const urls = page.media.length
      ? await this.storage.resolveUrls(page.media.map((asset) => asset.storagePath))
      : {};
    const media: ResolvedMediaAsset[] = page.media.map((asset) => ({
      ...asset,
      url: urls[asset.storagePath] ?? null,
    }));
    return this.toExperience({
      page: {
        id: page.id,
        title: page.title,
        recipientName: page.recipientName,
        birthdayDate: page.birthdayDate,
        theme: page.theme,
        settings: page.settings,
        publishedAt: page.publishedAt,
      },
      sections: page.sections,
      media,
    });
  }

  private toExperience(source: ExperienceSource): PublicExperience {
    const sorted = sortSections(source.sections);
    const audio = source.media.filter((asset) => asset.kind === 'audio');
    const gallery = source.media
      .filter((asset) => asset.kind === 'image')
      .sort((a, b) => a.order - b.order);
    const voice = source.page.settings.voiceMediaId
      ? (audio.find((asset) => asset.id === source.page.settings.voiceMediaId) ?? null)
      : null;
    const music = source.page.settings.musicMediaId
      ? (audio.find((asset) => asset.id === source.page.settings.musicMediaId) ?? null)
      : null;

    return {
      page: source.page,
      sections: sorted.filter((section) => section.visible),
      allSections: sorted,
      gallery,
      voice,
      music,
    };
  }

  async listLibrary(ownerId: string): Promise<LibraryItem[]> {
    const summaries = await this.repo.list(ownerId);
    const pages = await Promise.all(summaries.map((summary) => this.repo.getById(ownerId, summary.id)));
    const available = pages.filter((page): page is BirthdayPage => page !== null);
    const allPaths = available.flatMap((page) => page.media.map((asset) => asset.storagePath));
    const urls = allPaths.length ? await this.storage.resolveUrls(allPaths) : {};

    const items: LibraryItem[] = [];
    for (const page of available) {
      for (const asset of page.media) {
        items.push({
          ...asset,
          url: urls[asset.storagePath] ?? null,
          pageTitle: page.title,
          recipientName: page.recipientName,
          pageStatus: page.status,
        });
      }
    }
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  private async safeRecord(
    ownerId: string,
    birthdayPageId: string | null,
    type: ActivityEvent['type'],
    message: string,
  ): Promise<void> {
    try {
      await this.repo.recordActivity({ ownerId, birthdayPageId, type, message });
    } catch (error) {
      console.warn('[dearly] Activity could not be recorded.', error);
    }
  }
}
