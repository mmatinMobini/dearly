import type { BirthdayPageView, ResolvedMediaAsset } from '@/features/birthdays/model/types';

/** Pure page-cache updates used by the wizard (where media operations persist immediately). */

export function addMediaToPage(page: BirthdayPageView, asset: ResolvedMediaAsset): BirthdayPageView {
  return { ...page, media: [...page.media, asset] };
}

export function removeMediaFromPage(page: BirthdayPageView, mediaId: string): BirthdayPageView {
  const settings = { ...page.settings };
  if (settings.voiceMediaId === mediaId) settings.voiceMediaId = null;
  if (settings.musicMediaId === mediaId) {
    settings.musicMediaId = null;
    settings.musicTitle = null;
  }
  return { ...page, settings, media: page.media.filter((asset) => asset.id !== mediaId) };
}

export function updateMediaInPage(
  page: BirthdayPageView,
  mediaId: string,
  patch: Partial<ResolvedMediaAsset>,
): BirthdayPageView {
  return {
    ...page,
    media: page.media.map((asset) => (asset.id === mediaId ? { ...asset, ...patch } : asset)),
  };
}

export function reorderImagesInPage(
  page: BirthdayPageView,
  ordered: ResolvedMediaAsset[],
): BirthdayPageView {
  return {
    ...page,
    media: [
      ...page.media.filter((asset) => asset.kind !== 'image'),
      ...ordered.map((asset, index) => ({ ...asset, order: index })),
    ],
  };
}

export function attachAudioToPage(
  page: BirthdayPageView,
  slot: 'voice' | 'music',
  asset: ResolvedMediaAsset | null,
  previousId: string | null,
): BirthdayPageView {
  const media = page.media.filter((item) => item.id !== previousId && item.id !== asset?.id);
  const settings = { ...page.settings };
  if (slot === 'voice') {
    settings.voiceMediaId = asset ? asset.id : null;
  } else {
    settings.musicMediaId = asset ? asset.id : null;
    if (!asset) settings.musicTitle = null;
  }
  return { ...page, settings, media: asset ? [...media, asset] : media };
}
