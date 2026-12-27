import { afterEach, describe, expect, it, vi } from 'vitest';
import { findSectionOf, makeMediaAsset } from '../fixtures';
import type { Backend } from '@/infrastructure/contracts/backend';
import { MockAuthGateway } from '@/infrastructure/mock/mock-auth-gateway';
import { MockBirthdayRepository } from '@/infrastructure/mock/mock-birthday-repository';
import { MockMediaRepository } from '@/infrastructure/mock/mock-media-repository';
import { MockMediaStorage } from '@/infrastructure/mock/mock-storage';
import { createServices, type AppServices } from '@/infrastructure/services';
import { describeUploadError } from '@/infrastructure/services/media-service';
import { AppError } from '@/shared/lib/errors';
import { isValidShareToken } from '@/shared/utils/share-token';

function createMockServices(): AppServices {
  const storage = new MockMediaStorage();
  const backend: Backend = {
    mode: 'mock',
    auth: new MockAuthGateway(storage),
    birthdayRepository: new MockBirthdayRepository(),
    mediaRepository: new MockMediaRepository(),
    storage,
  };
  return createServices(backend);
}

async function signUpUser(services: AppServices, email: string, displayName = 'Test Creator') {
  const result = await services.auth.signUp({ email, displayName, password: 'birthday1' });
  if (!result.user) throw new Error('Expected a signed-in local user');
  return result.user;
}

describe('local demo authentication', () => {
  it('signs up, signs out, signs in, and notifies listeners', async () => {
    const services = createMockServices();
    const events: Array<string | null> = [];
    const unsubscribe = services.auth.onAuthStateChange((user) => events.push(user?.email ?? null));

    const result = await services.auth.signUp({
      displayName: '  Maya Chen ',
      email: 'Maya@Example.com',
      password: 'birthday1',
    });
    expect(result.requiresEmailConfirmation).toBe(false);
    expect(result.email).toBe('maya@example.com');
    expect(result.user).toMatchObject({ email: 'maya@example.com', displayName: 'Maya Chen', plan: 'free' });
    expect((await services.auth.getCurrentUser())?.id).toBe(result.user?.id);

    await expect(
      services.auth.signUp({ displayName: 'Maya Again', email: 'maya@example.com', password: 'birthday1' }),
    ).rejects.toMatchObject({ code: 'EMAIL_IN_USE' });

    await services.auth.signOut();
    expect(await services.auth.getCurrentUser()).toBeNull();

    await expect(
      services.auth.signIn({ email: 'maya@example.com', password: 'wrong-password1' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    await expect(
      services.auth.signIn({ email: 'nobody@example.com', password: 'birthday1' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });

    const signedIn = await services.auth.signIn({ email: 'MAYA@example.com', password: 'birthday1' });
    expect(signedIn.id).toBe(result.user?.id);
    expect(events).toEqual(['maya@example.com', null, 'maya@example.com']);

    unsubscribe();
    await services.auth.signOut();
    expect(events).toHaveLength(3);
  });

  it('updates profile display names', async () => {
    const services = createMockServices();
    const user = await signUpUser(services, 'maya@example.com', 'Maya');
    const updated = await services.auth.updateProfile(user.id, { displayName: '  Maya Chen  ' });
    expect(updated.displayName).toBe('Maya Chen');
    expect((await services.auth.getCurrentUser())?.displayName).toBe('Maya Chen');
    await expect(services.auth.updateProfile('missing-user', { displayName: 'X' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('supports the local password reset flow end to end', async () => {
    const services = createMockServices();
    await signUpUser(services, 'maya@example.com');
    await services.auth.signOut();

    const ticket = await services.auth.requestPasswordReset('MAYA@example.com');
    expect(ticket.delivery).toBe('local');
    if (ticket.delivery !== 'local') throw new Error('expected local ticket');
    expect(isValidShareToken(ticket.token)).toBe(true);

    await expect(
      services.auth.completePasswordReset({ email: 'maya@example.com', token: 'x'.repeat(24), password: 'newpass12' }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    await services.auth.completePasswordReset({
      email: 'maya@example.com',
      token: ticket.token,
      password: 'newpass12',
    });

    // Token is single-use.
    await expect(
      services.auth.completePasswordReset({ email: 'maya@example.com', token: ticket.token, password: 'another12' }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    await expect(
      services.auth.signIn({ email: 'maya@example.com', password: 'birthday1' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    const user = await services.auth.signIn({ email: 'maya@example.com', password: 'newpass12' });
    expect(user.email).toBe('maya@example.com');
    await expect(services.auth.requestPasswordReset('nobody@example.com')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});

describe('birthday drafts and persistence', () => {
  it('creates a draft with seven default sections and records activity', async () => {
    const services = createMockServices();
    const owner = await signUpUser(services, 'creator@example.com');
    const page = await services.birthdays.createDraft(owner.id, {
      recipientName: '  Noah  ',
      relationship: ' Best friend ',
    });

    expect(page.title).toBe('Noah’s birthday');
    expect(page.recipientName).toBe('Noah');
    expect(page.relationship).toBe('Best friend');
    expect(page.birthdayDate).toBeNull();
    expect(page.status).toBe('draft');
    expect(page.publishedAt).toBeNull();
    expect(page.media).toEqual([]);
    expect(page.sections).toHaveLength(7);
    expect(page.sections.map((section) => section.type)).toEqual([
      'opening',
      'gift',
      'cake',
      'gallery',
      'voice',
      'letter',
      'closing',
    ]);
    expect(page.sections.every((section) => section.visible && section.pageId === page.id)).toBe(true);
    expect(isValidShareToken(page.shareToken)).toBe(true);
    expect(findSectionOf(page, 'opening').config.title).toBe('Happy birthday, Noah.');

    const activities = await services.birthdays.listActivities(owner.id);
    expect(activities).toHaveLength(1);
    expect(activities[0]).toMatchObject({ type: 'created', birthdayPageId: page.id });
    expect(activities[0]?.message).toBe('Created “Noah’s birthday”');

    await expect(services.birthdays.createDraft(owner.id, { recipientName: '   ' })).rejects.toBeInstanceOf(
      AppError,
    );
  });

  it('saves edits, trims metadata, and leaves media rows to the media repository', async () => {
    const services = createMockServices();
    const owner = await signUpUser(services, 'creator@example.com');
    const page = await services.birthdays.createDraft(owner.id, { recipientName: 'Maya', title: 'Maya’s Day' });

    const opening = findSectionOf(page, 'opening');
    const edited = {
      ...page,
      title: '  Maya’s Golden Hour  ',
      relationship: '   ',
      birthdayDate: '1994-03-12',
      theme: { ...page.theme, background: 'starlight' as const },
      sections: page.sections.map((section) =>
        section.type === 'opening'
          ? { ...opening, visible: false, order: 6, config: { ...opening.config, title: 'Seventeen candles' } }
          : section,
      ),
      // Stray client media is not persisted by saveDraft; media flows through MediaService.
      media: [makeMediaAsset({ id: 'img-1', pageId: page.id })],
    };

    const saved = await services.birthdays.saveDraft(owner.id, edited);
    expect(saved.title).toBe('Maya’s Golden Hour');
    expect(saved.relationship).toBeNull();
    expect(saved.birthdayDate).toBe('1994-03-12');
    expect(saved.theme.background).toBe('starlight');
    const savedOpening = findSectionOf(saved, 'opening');
    expect(savedOpening.visible).toBe(false);
    expect(savedOpening.order).toBe(6);
    expect(savedOpening.config.title).toBe('Seventeen candles');
    expect(saved.media).toEqual([]);

    const reloaded = await services.birthdays.getForEditing(owner.id, page.id);
    expect(reloaded?.title).toBe('Maya’s Golden Hour');
    expect(reloaded?.sections).toHaveLength(7);
    expect(findSectionOf(reloaded!, 'opening').visible).toBe(false);
    expect(findSectionOf(reloaded!, 'opening').config.title).toBe('Seventeen candles');
    expect(reloaded?.media).toEqual([]);
  });
});

describe('publishing lifecycle and public access', () => {
  it('publishes, serves the public bundle, unpublishes, archives, and restores', async () => {
    const services = createMockServices();
    const owner = await signUpUser(services, 'creator@example.com');
    const draft = await services.birthdays.createDraft(owner.id, { recipientName: 'Maya' });
    const token = draft.shareToken;

    expect(await services.birthdays.getPublicExperience(token)).toBeNull();
    expect(await services.birthdays.getPublicExperience('not-a-valid-token')).toBeNull();
    expect(await services.birthdays.getPublicExperience('a'.repeat(24))).toBeNull();

    const published = await services.birthdays.publish(owner.id, draft.id);
    expect(published.status).toBe('published');
    expect(published.publishedAt).not.toBeNull();

    const experience = await services.birthdays.getPublicExperience(token);
    expect(experience).not.toBeNull();
    expect(experience?.page.id).toBe(draft.id);
    expect(experience?.page).not.toHaveProperty('ownerId');
    expect(experience?.sections).toHaveLength(7);
    expect(experience?.allSections).toHaveLength(7);
    expect(experience?.page.settings.voiceMediaId).toBeNull();

    // Hide one section: public bundle only includes visible ones.
    const hidden = {
      ...published,
      sections: published.sections.map((section) =>
        section.type === 'gift' ? ({ ...section, visible: false } as typeof section) : section,
      ),
    };
    await services.birthdays.saveDraft(owner.id, hidden);
    const afterHide = await services.birthdays.getPublicExperience(token);
    expect(afterHide?.sections).toHaveLength(6);
    expect(afterHide?.sections.map((section) => section.type)).not.toContain('gift');
    expect(afterHide?.allSections).toHaveLength(7);

    const unpublished = await services.birthdays.unpublish(owner.id, draft.id);
    expect(unpublished.status).toBe('draft');
    expect(unpublished.publishedAt).toBeNull();
    expect(unpublished.shareToken).toBe(token);
    expect(await services.birthdays.getPublicExperience(token)).toBeNull();

    const publishedAgain = await services.birthdays.publish(owner.id, draft.id);
    expect(publishedAgain.shareToken).toBe(token);
    expect(await services.birthdays.getPublicExperience(token)).not.toBeNull();

    const archived = await services.birthdays.archive(owner.id, draft.id);
    expect(archived.status).toBe('archived');
    expect(archived.publishedAt).toBeNull();
    expect(await services.birthdays.getPublicExperience(token)).toBeNull();

    const restored = await services.birthdays.restore(owner.id, draft.id);
    expect(restored.status).toBe('draft');
    expect(await services.birthdays.getPublicExperience(token)).toBeNull();

    const activities = await services.birthdays.listActivities(owner.id);
    expect(activities.map((event) => event.type)).toEqual(
      expect.arrayContaining(['created', 'published', 'unpublished', 'archived', 'restored']),
    );
  });

  it('sorts the dashboard list by most recently updated', async () => {
    const services = createMockServices();
    const owner = await signUpUser(services, 'creator@example.com');
    const first = await services.birthdays.createDraft(owner.id, { recipientName: 'First' });
    await services.birthdays.createDraft(owner.id, { recipientName: 'Second' });
    await new Promise((resolve) => setTimeout(resolve, 5));
    await services.birthdays.saveDraft(owner.id, { ...first, title: 'First — touched' });
    const list = await services.birthdays.list(owner.id);
    expect(list).toHaveLength(2);
    expect(list[0]?.title).toBe('First — touched');
  });
});

describe('owner isolation (mirrors RLS)', () => {
  it('blocks other accounts from reading, editing, publishing, or deleting someone else’s page', async () => {
    const services = createMockServices();
    const alice = await signUpUser(services, 'alice@example.com', 'Alice');
    const page = await services.birthdays.createDraft(alice.id, { recipientName: 'Maya' });
    const token = page.shareToken;

    const bob = await signUpUser(services, 'bob@example.com', 'Bob');

    expect(await services.birthdays.list(bob.id)).toEqual([]);
    expect(await services.birthdays.listLibrary(bob.id)).toEqual([]);
    expect(await services.birthdays.getForEditing(bob.id, page.id)).toBeNull();
    await expect(services.birthdays.saveDraft(bob.id, page)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(services.birthdays.publish(bob.id, page.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(services.birthdays.archive(bob.id, page.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(services.birthdays.duplicate(bob.id, page.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(services.birthdays.remove(bob.id, page.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await services.birthdays.getPublicExperience(token)).toBeNull();

    // Alice's data is untouched.
    const mine = await services.birthdays.getForEditing(alice.id, page.id);
    expect(mine?.title).toBe('Maya’s birthday');
    expect(await services.birthdays.list(alice.id)).toHaveLength(1);

    // Bob cannot publish or peek at Alice's page through the public path.
    await services.birthdays.publish(alice.id, page.id);
    const bobExperience = await services.birthdays.getPublicExperience(token);
    expect(bobExperience?.page.title).toBe('Maya’s birthday');
    expect(bobExperience?.page).not.toHaveProperty('ownerId');
  });
});

describe('media service with local storage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubMediaApis() {
    const close = vi.fn();
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({ width: 800, height: 600, close })),
    );
    class FakeAudio {
      preload = '';
      duration = 12.5;
      onloadedmetadata: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private currentSrc = '';
      get src() {
        return this.currentSrc;
      }
      set src(value: string) {
        this.currentSrc = value;
        queueMicrotask(() => this.onloadedmetadata?.());
      }
      removeAttribute() {}
      load() {}
    }
    vi.stubGlobal('Audio', FakeAudio);
    return { close };
  }

  function imageFile(name = 'Sunset at the pier.jpg') {
    return new File([new Uint8Array(2048)], name, { type: 'image/jpeg' });
  }

  function audioFile(name = 'A note for you.mp3') {
    return new File([new Uint8Array(4096)], name, { type: 'audio/mpeg' });
  }

  it('uploads optimized-ready images and audio with safe storage paths', async () => {
    stubMediaApis();
    const services = createMockServices();
    const owner = await signUpUser(services, 'creator@example.com');
    const page = await services.birthdays.createDraft(owner.id, { recipientName: 'Maya' });

    const image = await services.media.upload(owner.id, page.id, imageFile(), 'image');
    expect(image.kind).toBe('image');
    expect(image.mimeType).toBe('image/jpeg');
    expect(image.fileName).toBe('Sunset at the pier.jpg');
    expect(image.width).toBe(800);
    expect(image.height).toBe(600);
    expect(image.sizeBytes).toBe(2048);
    expect(image.order).toBe(0);
    expect(image.storagePath).toBe(`${owner.id}/${page.id}/${image.id}.jpg`);
    expect(image.storagePath).toMatch(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/);
    expect(image.url).toBeTruthy();

    const second = await services.media.upload(owner.id, page.id, imageFile('Beach day.jpg'), 'image');
    expect(second.order).toBe(1);

    const audio = await services.media.upload(owner.id, page.id, audioFile(), 'audio');
    expect(audio.kind).toBe('audio');
    expect(audio.mimeType).toBe('audio/mpeg');
    expect(audio.durationSeconds).toBe(12.5);
    expect(audio.storagePath).toMatch(/\.mp3$/);
    expect(audio.url).toBeTruthy();

    const saved = await services.birthdays.saveDraft(owner.id, {
      ...page,
      media: [image, second, audio],
      settings: { ...page.settings, voiceMediaId: audio.id },
    });
    expect(saved.media.find((asset) => asset.id === audio.id)?.url).toBeTruthy();

    await services.birthdays.publish(owner.id, page.id);
    const experience = await services.birthdays.getPublicExperience(page.shareToken);
    expect(experience?.gallery.map((asset) => asset.id)).toEqual([image.id, second.id]);
    expect(experience?.gallery.every((asset) => Boolean(asset.url))).toBe(true);
    expect(experience?.voice?.id).toBe(audio.id);
    expect(experience?.voice?.url).toBeTruthy();
    expect(experience?.music).toBeNull();

    const library = await services.birthdays.listLibrary(owner.id);
    expect(library).toHaveLength(3);
    expect(library.every((item) => item.url !== null && item.pageTitle === page.title)).toBe(true);
  });

  it('rejects unsupported files and uploads to pages owned by someone else', async () => {
    stubMediaApis();
    const services = createMockServices();
    const owner = await signUpUser(services, 'creator@example.com');
    const page = await services.birthdays.createDraft(owner.id, { recipientName: 'Maya' });

    const svg = new File(['<svg/>'], 'vector.svg', { type: 'image/svg+xml' });
    await expect(services.media.upload(owner.id, page.id, svg, 'image')).rejects.toMatchObject({
      code: 'UNSUPPORTED_FILE',
    });
    try {
      await services.media.upload(owner.id, page.id, svg, 'image');
    } catch (error) {
      expect(describeUploadError(error)).toContain('JPG, PNG, WebP, or GIF');
    }

    const other = await signUpUser(services, 'other@example.com');
    await expect(services.media.upload(other.id, page.id, audioFile(), 'audio')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(
      services.media.upload(owner.id, 'missing-page', audioFile(), 'audio'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('updates captions, removes media, and clears dangling page settings', async () => {
    stubMediaApis();
    const services = createMockServices();
    const owner = await signUpUser(services, 'creator@example.com');
    const page = await services.birthdays.createDraft(owner.id, { recipientName: 'Maya' });

    const voice = await services.media.upload(owner.id, page.id, audioFile(), 'audio');
    const music = await services.media.upload(owner.id, page.id, audioFile('Our song.mp3'), 'audio');
    await services.birthdays.saveDraft(owner.id, {
      ...page,
      media: [voice, music],
      settings: {
        voiceMediaId: voice.id,
        musicMediaId: music.id,
        musicTitle: 'Our song',
        musicVolume: 0.5,
      },
    });

    const updated = await services.media.updateCaption(owner.id, voice.id, '  A little hello  ');
    expect(updated.caption).toBe('A little hello');
    await expect(
      services.media.updateCaption(owner.id, voice.id, 'x'.repeat(241)),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    await services.media.remove(owner.id, music.id);
    let fresh = await services.birthdays.getForEditing(owner.id, page.id);
    expect(fresh?.media.map((asset) => asset.id)).toEqual([voice.id]);
    expect(fresh?.settings.musicMediaId).toBeNull();
    expect(fresh?.settings.musicTitle).toBeNull();
    expect(fresh?.settings.voiceMediaId).toBe(voice.id);

    await services.media.remove(owner.id, voice.id);
    fresh = await services.birthdays.getForEditing(owner.id, page.id);
    expect(fresh?.media).toEqual([]);
    expect(fresh?.settings.voiceMediaId).toBeNull();
    expect(await services.birthdays.listLibrary(owner.id)).toEqual([]);

    const other = await signUpUser(services, 'other@example.com');
    await expect(services.media.updateCaption(other.id, voice.id, 'Nope')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(services.media.remove(other.id, voice.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('replaces audio in place and remaps voice/music settings', async () => {
    stubMediaApis();
    const services = createMockServices();
    const owner = await signUpUser(services, 'creator@example.com');
    const page = await services.birthdays.createDraft(owner.id, { recipientName: 'Maya' });

    const voice = await services.media.upload(owner.id, page.id, audioFile('old.mp3'), 'audio');
    const imageA = await services.media.upload(owner.id, page.id, imageFile('a.jpg'), 'image');
    await services.media.upload(owner.id, page.id, imageFile('b.jpg'), 'image');
    await services.birthdays.saveDraft(owner.id, {
      ...page,
      media: [voice, imageA],
      settings: { ...page.settings, voiceMediaId: voice.id },
    });

    const newVoice = await services.media.replace(owner.id, voice.id, audioFile('new.mp3'));
    expect(newVoice.id).not.toBe(voice.id);
    let fresh = await services.birthdays.getForEditing(owner.id, page.id);
    expect(fresh?.settings.voiceMediaId).toBe(newVoice.id);
    expect(fresh?.media.map((asset) => asset.id)).not.toContain(voice.id);
    expect(fresh?.media.map((asset) => asset.id)).toContain(newVoice.id);

    const newImage = await services.media.replace(owner.id, imageA.id, imageFile('replacement.jpg'));
    expect(newImage.order).toBe(imageA.order);
    fresh = await services.birthdays.getForEditing(owner.id, page.id);
    expect(fresh?.media.map((asset) => asset.id)).not.toContain(imageA.id);
    expect(fresh?.media.map((asset) => asset.id)).toContain(newImage.id);
  });
});

describe('duplicate and delete', () => {
  it('duplicates a page with fresh ids, copied media, and remapped audio settings', async () => {
    const storage = new MockMediaStorage();
    const backend: Backend = {
      mode: 'mock',
      auth: new MockAuthGateway(storage),
      birthdayRepository: new MockBirthdayRepository(),
      mediaRepository: new MockMediaRepository(),
      storage,
    };
    const services = createServices(backend);
    const owner = await signUpUser(services, 'creator@example.com');
    const page = await services.birthdays.createDraft(owner.id, { recipientName: 'Maya', title: 'Maya’s Day' });

    const image = makeMediaAsset({ id: 'img-1', pageId: page.id, storagePath: `${owner.id}/${page.id}/img-1.jpg`, order: 0 });
    const voice = makeMediaAsset({
      id: 'voice-1',
      pageId: page.id,
      kind: 'audio',
      storagePath: `${owner.id}/${page.id}/voice-1.webm`,
      order: 0,
    });
    // Store blobs and media metadata the way MediaService would, then save settings.
    await storage.put(image.storagePath, new Blob([new Uint8Array(64)], { type: 'image/jpeg' }), 'image/jpeg');
    await storage.put(voice.storagePath, new Blob([new Uint8Array(128)], { type: 'audio/webm' }), 'audio/webm');
    await backend.mediaRepository.create(owner.id, {
      id: image.id,
      pageId: page.id,
      kind: 'image',
      storagePath: image.storagePath,
      mimeType: 'image/jpeg',
      fileName: 'img-1.jpg',
      sizeBytes: 64,
      width: 10,
      height: 10,
      durationSeconds: null,
      caption: 'A photo',
      order: 0,
    });
    await backend.mediaRepository.create(owner.id, {
      id: voice.id,
      pageId: page.id,
      kind: 'audio',
      storagePath: voice.storagePath,
      mimeType: 'audio/webm',
      fileName: 'voice-1.webm',
      sizeBytes: 128,
      width: null,
      height: null,
      durationSeconds: 2.5,
      caption: '',
      order: 0,
    });
    await services.birthdays.saveDraft(owner.id, {
      ...page,
      settings: { voiceMediaId: voice.id, musicMediaId: null, musicTitle: null, musicVolume: 0.4 },
    });

    const copy = await services.birthdays.duplicate(owner.id, page.id);
    expect(copy.id).not.toBe(page.id);
    expect(copy.title).toBe('Copy of Maya’s Day');
    expect(copy.shareToken).not.toBe(page.shareToken);
    expect(isValidShareToken(copy.shareToken)).toBe(true);
    expect(copy.status).toBe('draft');
    expect(copy.sections).toHaveLength(7);
    expect(copy.sections.every((section) => section.pageId === copy.id)).toBe(true);
    expect(copy.sections.some((section) => page.sections.some((orig) => orig.id === section.id))).toBe(false);

    expect(copy.media).toHaveLength(2);
    const copiedVoice = copy.media.find((asset) => asset.kind === 'audio');
    const copiedImage = copy.media.find((asset) => asset.kind === 'image');
    expect(copiedVoice?.id).not.toBe(voice.id);
    expect(copiedImage?.id).not.toBe(image.id);
    expect(copiedVoice?.storagePath).toContain(`/${copy.id}/`);
    expect(copiedVoice?.storagePath.endsWith('.webm')).toBe(true);
    expect(copiedImage?.storagePath).toContain(`/${copy.id}/`);
    expect(copiedVoice?.url).toBeTruthy();
    expect(copy.settings.voiceMediaId).toBe(copiedVoice?.id);
    expect(copy.settings.musicMediaId).toBeNull();

    expect(await services.birthdays.list(owner.id)).toHaveLength(2);
    const activities = await services.birthdays.listActivities(owner.id);
    expect(activities.some((event) => event.type === 'duplicated' && event.birthdayPageId === copy.id)).toBe(true);
  });

  it('deletes a page, its media, and records a page-less activity event', async () => {
    const services = createMockServices();
    const owner = await signUpUser(services, 'creator@example.com');
    const page = await services.birthdays.createDraft(owner.id, { recipientName: 'Maya' });
    await services.birthdays.publish(owner.id, page.id);

    await services.birthdays.remove(owner.id, page.id);
    expect(await services.birthdays.getForEditing(owner.id, page.id)).toBeNull();
    expect(await services.birthdays.list(owner.id)).toEqual([]);
    expect(await services.birthdays.getPublicExperience(page.shareToken)).toBeNull();

    const activities = await services.birthdays.listActivities(owner.id);
    const deleted = activities.find((event) => event.type === 'deleted');
    expect(deleted).toBeDefined();
    expect(deleted?.birthdayPageId).toBeNull();
    expect(deleted?.message).toBe('Deleted “Maya’s birthday”');

    await expect(services.birthdays.remove(owner.id, page.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('demo workspace seed', () => {
  it('seeds four varied projects once and keeps drafts private', async () => {
    const services = createMockServices();
    expect(services.auth.signInDemo).toBeTypeOf('function');
    const user = await services.auth.signInDemo!();
    expect(user.email).toBe('demo@dearly.app');
    expect(user.displayName).toBe('Maya Chen');

    const pages = await services.birthdays.list(user.id);
    expect(pages).toHaveLength(4);
    const statuses = pages.map((page) => page.status).sort();
    expect(statuses).toEqual(['archived', 'draft', 'published', 'published']);

    for (const summary of pages) {
      const detail = await services.birthdays.getForEditing(user.id, summary.id);
      expect(detail).not.toBeNull();
      expect(detail?.sections).toHaveLength(7);
      expect(detail?.shareToken).toBe(summary.shareToken);
      if (summary.status === 'published') {
        const experience = await services.birthdays.getPublicExperience(summary.shareToken);
        expect(experience).not.toBeNull();
        expect(experience?.sections.length).toBeGreaterThanOrEqual(4);
        expect(experience?.gallery.length).toBeGreaterThan(0);
        expect(experience?.gallery.every((asset) => Boolean(asset.url))).toBe(true);
      } else {
        expect(await services.birthdays.getPublicExperience(summary.shareToken)).toBeNull();
      }
    }

    // Signing in again does not duplicate the sample workspace.
    await services.auth.signInDemo!();
    expect(await services.birthdays.list(user.id)).toHaveLength(4);
  });
});
