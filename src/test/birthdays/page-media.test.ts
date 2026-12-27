import { describe, expect, it } from 'vitest';
import {
  addMediaToPage,
  attachAudioToPage,
  removeMediaFromPage,
  reorderImagesInPage,
  updateMediaInPage,
} from '@/features/birthdays/utils/page-media';
import { makeMediaAsset, makePageView } from '../fixtures';

const imageA = makeMediaAsset({ id: 'img-a', storagePath: 'a.jpg', order: 0 });
const imageB = makeMediaAsset({ id: 'img-b', storagePath: 'b.jpg', order: 1 });
const voice = makeMediaAsset({ id: 'voice-1', kind: 'audio', storagePath: 'v.webm', order: 0 });
const music = makeMediaAsset({ id: 'music-1', kind: 'audio', storagePath: 'm.mp3', order: 1 });
const replacement = makeMediaAsset({ id: 'voice-2', kind: 'audio', storagePath: 'v2.webm', order: 0 });

function pageWithMedia() {
  return makePageView({
    media: [imageA, imageB, voice, music],
    settings: { voiceMediaId: 'voice-1', musicMediaId: 'music-1', musicTitle: 'Our song', musicVolume: 0.5 },
  });
}

describe('page-media helpers', () => {
  it('adds media without mutating the source page', () => {
    const page = makePageView();
    const next = addMediaToPage(page, imageA);
    expect(next.media).toHaveLength(1);
    expect(page.media).toHaveLength(0);
  });

  it('removes media and clears matching voice/music references', () => {
    const page = pageWithMedia();

    const withoutMusic = removeMediaFromPage(page, 'music-1');
    expect(withoutMusic.media.map((asset) => asset.id)).toEqual(['img-a', 'img-b', 'voice-1']);
    expect(withoutMusic.settings.musicMediaId).toBeNull();
    expect(withoutMusic.settings.musicTitle).toBeNull();
    expect(withoutMusic.settings.voiceMediaId).toBe('voice-1');

    const withoutVoice = removeMediaFromPage(page, 'voice-1');
    expect(withoutVoice.settings.voiceMediaId).toBeNull();
    expect(withoutVoice.settings.musicMediaId).toBe('music-1');
    expect(withoutVoice.settings.musicTitle).toBe('Our song');
  });

  it('updates an asset in place', () => {
    const updated = updateMediaInPage(pageWithMedia(), 'img-a', { caption: 'Golden hour', order: 5 });
    const asset = updated.media.find((item) => item.id === 'img-a');
    expect(asset?.caption).toBe('Golden hour');
    expect(asset?.order).toBe(5);
    expect(updated.media.find((item) => item.id === 'img-b')?.caption).toBe('');
  });

  it('reorders images by order index while keeping audio assets', () => {
    const reordered = reorderImagesInPage(pageWithMedia(), [imageB, imageA]);
    expect(reordered.media.filter((asset) => asset.kind === 'image').map((asset) => [asset.id, asset.order])).toEqual([
      ['img-b', 0],
      ['img-a', 1],
    ]);
    expect(reordered.media.filter((asset) => asset.kind === 'audio')).toHaveLength(2);
  });

  it('attaches voice audio and drops the previous file', () => {
    const next = attachAudioToPage(pageWithMedia(), 'voice', replacement, 'voice-1');
    expect(next.settings.voiceMediaId).toBe('voice-2');
    expect(next.media.map((asset) => asset.id)).toContain('voice-2');
    expect(next.media.map((asset) => asset.id)).not.toContain('voice-1');
    expect(next.media.filter((asset) => asset.kind === 'audio')).toHaveLength(2);
  });

  it('clears a voice slot when passing null', () => {
    const next = attachAudioToPage(pageWithMedia(), 'voice', null, 'voice-1');
    expect(next.settings.voiceMediaId).toBeNull();
    expect(next.media.map((asset) => asset.id)).not.toContain('voice-1');
    expect(next.settings.musicMediaId).toBe('music-1');
  });

  it('attaches and clears music, resetting the title when removed', () => {
    const attached = attachAudioToPage(
      makePageView({ media: [imageA] }),
      'music',
      music,
      null,
    );
    expect(attached.settings.musicMediaId).toBe('music-1');
    expect(attached.media.map((asset) => asset.id)).toEqual(['img-a', 'music-1']);

    const cleared = attachAudioToPage(pageWithMedia(), 'music', null, 'music-1');
    expect(cleared.settings.musicMediaId).toBeNull();
    expect(cleared.settings.musicTitle).toBeNull();
    expect(cleared.media.map((asset) => asset.id)).not.toContain('music-1');
  });

  it('does not duplicate an asset that is re-attached in place', () => {
    const next = attachAudioToPage(pageWithMedia(), 'music', music, 'music-1');
    expect(next.media.filter((asset) => asset.id === 'music-1')).toHaveLength(1);
    expect(next.settings.musicMediaId).toBe('music-1');
  });
});
