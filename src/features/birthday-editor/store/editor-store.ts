import { create } from 'zustand';
import type {
  BirthdayPageView,
  BirthdaySection,
  BirthdaySettings,
  ResolvedMediaAsset,
  SectionConfigMap,
  SectionType,
} from '@/features/birthdays/model/types';
import { normalizeSettings } from '@/features/birthdays/utils/page-helpers';
import type { ThemeConfig } from '@/features/themes/model/types';

export type EditorPanel = 'content' | 'design' | 'media' | 'details';
export type EditorDevice = 'desktop' | 'mobile';
export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

type MetadataPatch = Partial<Pick<BirthdayPageView, 'title' | 'recipientName' | 'relationship' | 'birthdayDate'>>;

export interface EditorState {
  page: BirthdayPageView | null;
  hydratedFor: string | null;
  revision: number;
  savedRevision: number;
  saveStatus: SaveStatus;
  saveError: string | null;
  lastSavedAt: number | null;
  panel: EditorPanel;
  selectedSection: SectionType | null;
  device: EditorDevice;

  hydrate: (page: BirthdayPageView) => void;
  clear: () => void;
  setPanel: (panel: EditorPanel) => void;
  setSelectedSection: (type: SectionType | null) => void;
  setDevice: (device: EditorDevice) => void;
  patchMetadata: (patch: MetadataPatch) => void;
  updateSectionConfig: <T extends SectionType>(type: T, patch: Partial<SectionConfigMap[T]>) => void;
  setSectionVisible: (type: SectionType, visible: boolean) => void;
  setSections: (sections: BirthdaySection[]) => void;
  setTheme: (theme: ThemeConfig) => void;
  patchSettings: (patch: Partial<BirthdaySettings>) => void;
  addMedia: (asset: ResolvedMediaAsset) => void;
  updateMediaAsset: (id: string, patch: Partial<ResolvedMediaAsset>) => void;
  removeMediaAssets: (ids: string[]) => void;
  replaceMediaAsset: (oldId: string, asset: ResolvedMediaAsset) => void;
  setMediaOrder: (kind: 'image', ordered: ResolvedMediaAsset[]) => void;

  markSaving: (revision: number) => void;
  markSaved: (revision: number, savedPage: BirthdayPageView) => void;
  markSaveError: (revision: number, message: string) => void;
  retrySave: () => void;
  /** Refresh from server after publish/unpublish/etc. without discarding newer local edits. */
  applyServerPage: (page: BirthdayPageView) => void;
}

const INITIAL = {
  page: null,
  hydratedFor: null,
  revision: 0,
  savedRevision: 0,
  saveStatus: 'idle' as SaveStatus,
  saveError: null,
  lastSavedAt: null,
  panel: 'content' as EditorPanel,
  selectedSection: 'opening' as SectionType | null,
  device: 'desktop' as EditorDevice,
};

export const useEditorStore = create<EditorState>()((set, get) => {
  const touch = (mutate: (page: BirthdayPageView) => BirthdayPageView) => {
    const state = get();
    if (!state.page) return;
    const next = mutate(state.page);
    if (next === state.page) return;
    set({
      page: next,
      revision: state.revision + 1,
      saveStatus: 'dirty',
      saveError: null,
    });
  };

  return {
    ...INITIAL,

    hydrate: (page) => {
      const state = get();
      // Never clobber unsaved working-copy edits with a background refetch of the same page.
      if (state.page && state.hydratedFor === page.id && state.revision > state.savedRevision) return;
      set({
        page,
        hydratedFor: page.id,
        revision: 0,
        savedRevision: 0,
        saveStatus: 'idle',
        saveError: null,
        lastSavedAt: null,
      });
    },

    clear: () => set({ ...INITIAL }),

    setPanel: (panel) => set({ panel }),
    setSelectedSection: (type) => set({ selectedSection: type }),
    setDevice: (device) => set({ device }),

    patchMetadata: (patch) => {
      touch((page) => ({ ...page, ...patch }));
    },

    updateSectionConfig: (type, patch) => {
      touch((page) => ({
        ...page,
        sections: page.sections.map((section) =>
          section.type === type
            ? ({ ...section, config: { ...section.config, ...patch } } as BirthdaySection)
            : section,
        ),
      }));
    },

    setSectionVisible: (type, visible) => {
      touch((page) => ({
        ...page,
        sections: page.sections.map((section) =>
          section.type === type ? ({ ...section, visible } as BirthdaySection) : section,
        ),
      }));
    },

    setSections: (sections) => {
      touch((page) => ({ ...page, sections }));
    },

    setTheme: (theme) => {
      touch((page) => ({ ...page, theme }));
    },

    patchSettings: (patch) => {
      touch((page) => ({ ...page, settings: normalizeSettings({ ...page.settings, ...patch }) }));
    },

    addMedia: (asset) => {
      touch((page) => ({ ...page, media: [...page.media, asset] }));
    },

    updateMediaAsset: (id, patch) => {
      touch((page) => ({
        ...page,
        media: page.media.map((asset) => (asset.id === id ? { ...asset, ...patch } : asset)),
      }));
    },

    removeMediaAssets: (ids) => {
      const remove = new Set(ids);
      if (remove.size === 0) return;
      touch((page) => {
        const settings = { ...page.settings };
        if (settings.voiceMediaId && remove.has(settings.voiceMediaId)) settings.voiceMediaId = null;
        if (settings.musicMediaId && remove.has(settings.musicMediaId)) {
          settings.musicMediaId = null;
          settings.musicTitle = null;
        }
        return {
          ...page,
          settings,
          media: page.media.filter((asset) => !remove.has(asset.id)),
        };
      });
    },

    replaceMediaAsset: (oldId, asset) => {
      const state = get();
      if (!state.page) return;
      const settings = { ...state.page.settings };
      if (settings.voiceMediaId === oldId) settings.voiceMediaId = asset.id;
      if (settings.musicMediaId === oldId) settings.musicMediaId = asset.id;
      const next: BirthdayPageView = {
        ...state.page,
        settings,
        media: state.page.media.map((item) => (item.id === oldId ? asset : item)),
      };
      // The media service already persisted the replacement, so this is not a dirty page edit.
      set({ page: next });
    },

    setMediaOrder: (kind, ordered) => {
      touch((page) => ({
        ...page,
        media: [
          ...page.media.filter((asset) => asset.kind !== kind),
          ...ordered.map((asset, index) => ({ ...asset, order: index })),
        ],
      }));
    },

    markSaving: (revision) => {
      set({ saveStatus: 'saving', saveError: null });
      void revision;
    },

    markSaved: (revision, savedPage) => {
      const state = get();
      if (!state.page || state.hydratedFor !== savedPage.id) return;
      const isLatest = state.revision === revision;
      if (isLatest) {
        set({
          // Keep the local page if the user edited again while the request was in flight.
          page: savedPage,
          savedRevision: Math.max(state.savedRevision, revision),
          saveStatus: 'saved',
          saveError: null,
          lastSavedAt: Date.now(),
        });
      } else {
        set({
          savedRevision: Math.max(state.savedRevision, revision),
          saveStatus: state.saveStatus === 'error' ? 'error' : 'dirty',
          saveError: state.saveStatus === 'error' ? state.saveError : null,
          lastSavedAt: Date.now(),
        });
      }
    },

    markSaveError: (revision, message) => {
      const state = get();
      if (!state.page) return;
      if (state.savedRevision >= revision) return;
      set({
        saveStatus: 'error',
        saveError: message,
        savedRevision: Math.min(state.savedRevision, revision - 1),
      });
    },

    retrySave: () => {
      const state = get();
      if (!state.page) return;
      if (state.revision > state.savedRevision) {
        set({ saveStatus: 'dirty', saveError: null });
      }
    },

    applyServerPage: (page) => {
      const state = get();
      if (!state.page) {
        set({ page, hydratedFor: page.id });
        return;
      }
      // Preserve unsaved text edits if any; otherwise adopt the server snapshot.
      const hasUnsaved = state.revision > state.savedRevision;
      set(
        hasUnsaved
          ? { page: { ...state.page, status: page.status, publishedAt: page.publishedAt, shareToken: page.shareToken, updatedAt: page.updatedAt } }
          : {
              page,
              saveStatus: 'idle',
              saveError: null,
              savedRevision: state.revision,
              lastSavedAt: state.lastSavedAt ?? Date.now(),
            },
      );
    },
  };
});
