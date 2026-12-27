import { beforeEach, describe, expect, it } from 'vitest';
import { useEditorStore } from '@/features/birthday-editor/store/editor-store';
import { findSectionOf, makeMediaAsset, makePageView } from '../fixtures';

const store = () => useEditorStore.getState();

beforeEach(() => {
  store().clear();
});

describe('editor store hydration', () => {
  it('starts from a clean default state', () => {
    const state = store();
    expect(state.page).toBeNull();
    expect(state.hydratedFor).toBeNull();
    expect(state.saveStatus).toBe('idle');
    expect(state.panel).toBe('content');
    expect(state.device).toBe('desktop');
  });

  it('hydrates the working copy and resets save bookkeeping', () => {
    store().setPanel('design');
    store().setDevice('mobile');
    store().hydrate(makePageView());
    const state = store();
    expect(state.page?.id).toBe('page-1');
    expect(state.hydratedFor).toBe('page-1');
    expect(state.revision).toBe(0);
    expect(state.savedRevision).toBe(0);
    expect(state.saveStatus).toBe('idle');
    // View preferences survive hydration.
    expect(state.panel).toBe('design');
    expect(state.device).toBe('mobile');
  });

  it('does not clobber unsaved edits when the same page is hydrated again', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'Local draft title' });
    store().hydrate(makePageView({ title: 'Server title' }));
    expect(store().page?.title).toBe('Local draft title');
    expect(store().revision).toBe(1);
  });

  it('replaces the working copy when hydrating a different page', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'Local draft title' });
    store().hydrate(makePageView({ id: 'page-2', title: 'Another page' }));
    expect(store().hydratedFor).toBe('page-2');
    expect(store().page?.title).toBe('Another page');
    expect(store().revision).toBe(0);
    expect(store().saveStatus).toBe('idle');
  });

  it('clears everything back to defaults', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'Changed' });
    store().setPanel('media');
    store().clear();
    expect(store().page).toBeNull();
    expect(store().hydratedFor).toBeNull();
    expect(store().panel).toBe('content');
    expect(store().saveStatus).toBe('idle');
  });
});

describe('editing actions', () => {
  it('ignores edits when no page is loaded', () => {
    store().patchMetadata({ title: 'Nope' });
    store().setTheme(makePageView().theme);
    expect(store().page).toBeNull();
    expect(store().revision).toBe(0);
  });

  it('patches metadata and marks the page dirty', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'New title', relationship: 'Friend' });
    const state = store();
    expect(state.page?.title).toBe('New title');
    expect(state.page?.relationship).toBe('Friend');
    expect(state.page?.recipientName).toBe('Maya');
    expect(state.revision).toBe(1);
    expect(state.saveStatus).toBe('dirty');
  });

  it('updates one section config without touching the others', () => {
    store().hydrate(makePageView());
    store().updateSectionConfig('opening', { title: 'Hello there' });
    const page = store().page!;
    expect(findSectionOf(page, 'opening').config.title).toBe('Hello there');
    expect(findSectionOf(page, 'opening').config.message).toContain('Today is all about you');
    expect(findSectionOf(page, 'letter').config.title).toBe('A letter for you');
    expect(store().revision).toBe(1);
  });

  it('toggles section visibility and replaces section lists', () => {
    store().hydrate(makePageView());
    store().setSectionVisible('gift', false);
    expect(findSectionOf(store().page!, 'gift').visible).toBe(false);

    const reversed = [...store().page!.sections].reverse().map((section, index) => ({
      ...section,
      order: index,
    })) as ReturnType<typeof makePageView>['sections'];
    store().setSections(reversed);
    expect(store().page!.sections[0]?.type).toBe('closing');
    expect(store().revision).toBe(2);
  });

  it('sets the theme and normalizes settings patches', () => {
    store().hydrate(makePageView());
    const theme = { ...makePageView().theme, background: 'starlight' as const };
    store().setTheme(theme);
    expect(store().page?.theme.background).toBe('starlight');

    store().patchSettings({ musicVolume: 5, musicTitle: '   ', voiceMediaId: 'voice-9' });
    expect(store().page?.settings.musicVolume).toBe(1);
    expect(store().page?.settings.musicTitle).toBeNull();
    expect(store().page?.settings.voiceMediaId).toBe('voice-9');
  });
});

describe('media actions', () => {
  const imageA = makeMediaAsset({ id: 'img-a', order: 0, storagePath: 'a.jpg' });
  const imageB = makeMediaAsset({ id: 'img-b', order: 1, storagePath: 'b.jpg' });
  const voice = makeMediaAsset({ id: 'voice-1', kind: 'audio', order: 0, storagePath: 'v.webm' });
  const music = makeMediaAsset({ id: 'music-1', kind: 'audio', order: 1, storagePath: 'm.mp3' });

  function hydrateWithMedia() {
    store().hydrate(
      makePageView({
        media: [imageA, imageB, voice, music],
        settings: { voiceMediaId: 'voice-1', musicMediaId: 'music-1', musicTitle: 'Our song', musicVolume: 0.5 },
      }),
    );
  }

  it('adds and updates media assets', () => {
    store().hydrate(makePageView());
    store().addMedia(imageA);
    store().updateMediaAsset('img-a', { caption: 'Sunset' });
    expect(store().page?.media).toHaveLength(1);
    expect(store().page?.media[0]?.caption).toBe('Sunset');
    expect(store().revision).toBe(2);
  });

  it('removes assets and clears dangling audio references', () => {
    hydrateWithMedia();
    store().removeMediaAssets(['music-1']);
    expect(store().page?.settings.musicMediaId).toBeNull();
    expect(store().page?.settings.musicTitle).toBeNull();
    expect(store().page?.media.map((asset) => asset.id)).not.toContain('music-1');

    store().removeMediaAssets(['voice-1', 'img-a']);
    expect(store().page?.settings.voiceMediaId).toBeNull();
    expect(store().page?.media.map((asset) => asset.id)).toEqual(['img-b']);
  });

  it('ignores empty removals', () => {
    hydrateWithMedia();
    store().removeMediaAssets([]);
    expect(store().revision).toBe(0);
    expect(store().saveStatus).toBe('idle');
  });

  it('replaces an audio asset and remaps settings without dirtying the page', () => {
    hydrateWithMedia();
    const replacement = makeMediaAsset({ id: 'voice-2', kind: 'audio', storagePath: 'v2.webm' });
    store().replaceMediaAsset('voice-1', replacement);
    expect(store().page?.settings.voiceMediaId).toBe('voice-2');
    expect(store().page?.media.find((asset) => asset.id === 'voice-1')).toBeUndefined();
    expect(store().page?.media.find((asset) => asset.id === 'voice-2')).toBeDefined();
    expect(store().revision).toBe(0);
    expect(store().saveStatus).toBe('idle');
  });

  it('reorders images while keeping audio in place', () => {
    hydrateWithMedia();
    store().setMediaOrder('image', [imageB, imageA]);
    const page = store().page!;
    expect(page.media.filter((asset) => asset.kind === 'image').map((asset) => [asset.id, asset.order])).toEqual([
      ['img-b', 0],
      ['img-a', 1],
    ]);
    expect(page.media.filter((asset) => asset.kind === 'audio')).toHaveLength(2);
    expect(store().saveStatus).toBe('dirty');
  });
});

describe('save lifecycle', () => {
  it('tracks saving and saved for the latest revision', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'Fresh title' });
    store().markSaving(1);
    expect(store().saveStatus).toBe('saving');

    const saved = makePageView({ title: 'Fresh title', updatedAt: '2026-02-01T00:00:00.000Z' });
    store().markSaved(1, saved);
    const state = store();
    expect(state.page).toBe(saved);
    expect(state.savedRevision).toBe(1);
    expect(state.saveStatus).toBe('saved');
    expect(state.saveError).toBeNull();
    expect(typeof state.lastSavedAt).toBe('number');
  });

  it('keeps the local page and stays dirty when edits land mid-save', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'First edit' });
    store().markSaving(1);
    store().patchMetadata({ title: 'Second edit' });
    expect(store().revision).toBe(2);

    store().markSaved(1, makePageView({ title: 'First edit' }));
    const state = store();
    expect(state.page?.title).toBe('Second edit');
    expect(state.savedRevision).toBe(1);
    expect(state.saveStatus).toBe('dirty');
  });

  it('ignores save results for a page that is no longer open', () => {
    store().hydrate(makePageView({ id: 'page-2', title: 'Other' }));
    store().markSaved(1, makePageView({ id: 'page-1', title: 'Stale' }));
    expect(store().page?.id).toBe('page-2');
    expect(store().saveStatus).toBe('idle');
  });

  it('records save errors and recovers on retry', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'Unsaved title' });
    store().markSaving(1);
    store().markSaveError(1, 'Network down');
    expect(store().saveStatus).toBe('error');
    expect(store().saveError).toBe('Network down');
    expect(store().savedRevision).toBe(0);

    store().retrySave();
    expect(store().saveStatus).toBe('dirty');
    expect(store().saveError).toBeNull();
  });

  it('does not regress an already-saved revision with a late error', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'Saved title' });
    store().markSaved(1, makePageView({ title: 'Saved title' }));
    store().markSaveError(1, 'Late failure');
    expect(store().saveStatus).toBe('saved');
    expect(store().saveError).toBeNull();
  });

  it('never applies saved pages while an error is pending for a newer revision', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'One' });
    store().markSaveError(1, 'Failed');
    expect(store().saveStatus).toBe('error');
    expect(store().page?.title).toBe('One');
  });
});

describe('applyServerPage', () => {
  it('adopts the server snapshot when there are no unsaved edits', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'Published title' });
    store().markSaved(1, makePageView({ title: 'Published title' }));

    const published = makePageView({
      title: 'Published title',
      status: 'published',
      publishedAt: '2026-02-02T00:00:00.000Z',
    });
    store().applyServerPage(published);
    expect(store().page).toEqual(published);
    expect(store().saveStatus).toBe('idle');
    expect(store().savedRevision).toBe(1);
  });

  it('preserves unsaved local edits and only adopts server status fields', () => {
    store().hydrate(makePageView());
    store().patchMetadata({ title: 'Still typing' });

    const published = makePageView({
      title: 'Older server title',
      status: 'published',
      publishedAt: '2026-02-02T00:00:00.000Z',
      updatedAt: '2026-02-02T00:00:00.000Z',
    });
    store().applyServerPage(published);
    expect(store().page?.title).toBe('Still typing');
    expect(store().page?.status).toBe('published');
    expect(store().page?.publishedAt).toBe('2026-02-02T00:00:00.000Z');
    expect(store().saveStatus).toBe('dirty');
  });

  it('hydrates when no page is loaded', () => {
    const page = makePageView();
    store().applyServerPage(page);
    expect(store().page).toBe(page);
    expect(store().hydratedFor).toBe(page.id);
  });
});
