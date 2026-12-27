import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import confetti from 'canvas-confetti';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPublicExperienceFromView } from '@/features/birthdays/utils/page-helpers';
import { PublicExperience } from '@/features/public-experience/components/public-experience';
import { makeMediaAsset, makePageView } from '../fixtures';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

const confettiMock = vi.mocked(confetti);

function buildExperience(options: { withAudio?: boolean } = {}) {
  const { withAudio = true } = options;
  const media = [
    makeMediaAsset({
      id: 'img-1',
      order: 0,
      storagePath: 'owner-1/page-1/img-1.jpg',
      url: 'blob:dearly-photo-1',
      caption: 'Golden hour by the pier',
    }),
    makeMediaAsset({
      id: 'img-2',
      order: 1,
      storagePath: 'owner-1/page-1/img-2.jpg',
      url: 'blob:dearly-photo-2',
      caption: 'Sunday pancakes',
    }),
  ];
  if (withAudio) {
    media.push(
      makeMediaAsset({
        id: 'voice-1',
        kind: 'audio',
        order: 0,
        storagePath: 'owner-1/page-1/voice-1.webm',
        fileName: 'voice-note.webm',
        url: 'blob:dearly-voice',
      }),
      makeMediaAsset({
        id: 'music-1',
        kind: 'audio',
        order: 1,
        storagePath: 'owner-1/page-1/music-1.mp3',
        fileName: 'our-song.mp3',
        url: 'blob:dearly-music',
      }),
    );
  }
  const page = makePageView({
    title: 'Maya’s Golden Hour',
    recipientName: 'Maya',
    media,
    settings: withAudio
      ? { voiceMediaId: 'voice-1', musicMediaId: 'music-1', musicTitle: 'Our song', musicVolume: 0.5 }
      : { voiceMediaId: null, musicMediaId: null, musicTitle: null, musicVolume: 0.55 },
  });
  return { page, experience: buildPublicExperienceFromView(page) };
}

function renderExperience(
  experience: ReturnType<typeof buildExperience>['experience'],
  mode: 'live' | 'preview' = 'live',
) {
  return render(
    <MemoryRouter>
      <PublicExperience experience={experience} mode={mode} />
    </MemoryRouter>,
  );
}

async function begin(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /open your surprise/i }));
  await screen.findByRole('main', { name: /birthday experience for maya/i });
}

beforeEach(() => {
  confettiMock.mockClear();
});

describe('PublicExperience intro', () => {
  it('opens on an elegant cover and never autoplays media', async () => {
    const { experience } = buildExperience();
    const { container } = renderExperience(experience);

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent(/Happy birthday,\s*Maya\./);
    expect(screen.getByText('Maya’s Golden Hour')).toBeInTheDocument();
    expect(screen.getByText('Made just for Maya')).toBeInTheDocument();
    expect(screen.getByText('March 12')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open your surprise/i })).toBeInTheDocument();

    // Nothing from the story is rendered before the recipient chooses to begin.
    expect(screen.queryByRole('main')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /background music/i })).not.toBeInTheDocument();
    expect(container.querySelectorAll('audio')).toHaveLength(0);
    expect(screen.getByText(/sound stays off until you turn it on/i)).toBeInTheDocument();
  });

  it('sets the theme variables and dataset on the experience root', () => {
    const { experience } = buildExperience();
    const { container } = renderExperience(experience);
    const root = container.querySelector('.dearly-experience');
    expect(root).not.toBeNull();
    expect(root).toHaveAttribute('data-background', experience.page.theme.background);
    expect(root).toHaveAttribute('data-heading-font', experience.page.theme.headingFont);
    expect(root).toHaveAttribute('data-body-font', experience.page.theme.bodyFont);
    expect(root).toHaveAttribute('data-corners', experience.page.theme.corners);
    expect(root).toHaveAttribute('data-motion', experience.page.theme.motion);
    expect((root as HTMLElement).style.getPropertyValue('--exp-canvas')).toBeTruthy();
    expect((root as HTMLElement).style.getPropertyValue('--exp-accent')).toBeTruthy();
  });
});

describe('PublicExperience story flow', () => {
  it('reveals every section after beginning and keeps music off until asked', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience();
    const { container } = renderExperience(experience);
    await begin(user);

    // Opening note and closing moment both carry the recipient's name.
    expect(screen.getAllByRole('heading', { name: 'Happy birthday, Maya.' })).toHaveLength(2);
    expect(screen.getByText(/Today is all about you/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'A little surprise' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Make a wish' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Moments I keep' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'A note in my voice' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'A letter for you' })).toBeInTheDocument();
    expect(screen.getByText('Here’s to a year as wonderful as you are.')).toBeInTheDocument();
    expect(screen.getByText('Dear Maya,')).toBeInTheDocument();
    expect(screen.getAllByText(/Made with Dearly/)).toHaveLength(1);

    // Background music is mounted paused with preload="none"; no autoplay.
    const musicToggle = screen.getByRole('button', { name: 'Play background music' });
    expect(musicToggle).toHaveAttribute('aria-pressed', 'false');
    const music = container.querySelector<HTMLAudioElement>('audio[aria-label="Background music: Our song"]');
    expect(music).not.toBeNull();
    expect(music?.getAttribute('preload')).toBe('none');
    expect(music?.paused).toBe(true);
    expect(screen.queryByRole('button', { name: 'Pause background music' })).not.toBeInTheDocument();

    await user.click(musicToggle);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Pause background music' })).toHaveAttribute('aria-pressed', 'true');
    });
    expect(music?.paused).toBe(false);
    expect(screen.getByText('Now playing')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pause background music' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Play background music' })).toHaveAttribute('aria-pressed', 'false');
    });
    expect(music?.paused).toBe(true);
    expect(screen.getByText('Music · tap to play')).toBeInTheDocument();
  });

  it('treats pausing while music is still starting as a normal pause, not a playback error', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience();
    const { container } = renderExperience(experience);
    await begin(user);

    const music = container.querySelector<HTMLAudioElement>('audio[aria-label="Background music: Our song"]')!;
    let rejectPlay: ((reason: unknown) => void) | null = null;
    const playSpy = vi.spyOn(music, 'play').mockImplementation(() => {
      Object.defineProperty(music, 'paused', { configurable: true, value: false });
      return new Promise<void>((_resolve, reject) => {
        rejectPlay = reject;
      });
    });
    const pauseSpy = vi.spyOn(music, 'pause').mockImplementation(() => {
      Object.defineProperty(music, 'paused', { configurable: true, value: true });
      music.dispatchEvent(new Event('pause'));
      // Browsers reject a pending play() promise with AbortError when paused.
      rejectPlay?.(new DOMException('The play() request was interrupted by a call to pause().', 'AbortError'));
    });

    // The control still reads "Play background music" until the browser fires `play`,
    // so a quick second tap lands in the pause branch and interrupts the request.
    await user.click(screen.getByRole('button', { name: 'Play background music' }));
    await user.click(screen.getByRole('button', { name: 'Play background music' }));

    await waitFor(() => expect(pauseSpy).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText('Music · tap to play')).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: /retry background music/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Couldn’t play/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play background music' })).toHaveAttribute('aria-pressed', 'false');

    playSpy.mockRestore();
    pauseSpy.mockRestore();
  });

  it('lets the recipient open and close the envelope surprise', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience();
    renderExperience(experience);
    await begin(user);

    expect(screen.queryByText(/A whole day made for celebrating you/)).not.toBeInTheDocument();
    const envelope = screen.getByRole('button', { name: 'Open the envelope' });
    expect(envelope).toHaveAttribute('aria-expanded', 'false');

    await user.click(envelope);
    expect(screen.getByText(/A whole day made for celebrating you/)).toBeInTheDocument();
    const closeEnvelope = screen.getByRole('button', { name: 'Close the envelope' });
    expect(closeEnvelope).toHaveAttribute('aria-expanded', 'true');

    await user.click(closeEnvelope);
    expect(screen.queryByText(/A whole day made for celebrating you/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open the envelope' })).toBeInTheDocument();
  });

  it('blows out all candles, celebrates with confetti, and allows relighting', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience();
    renderExperience(experience, 'live');
    await begin(user);

    const cake = screen.getByRole('group', { name: 'Birthday cake with 5 of 5 candles lit' });
    expect(within(cake).getAllByRole('button')).toHaveLength(5);
    expect(screen.getByText(/Tap each candle to blow it out/)).toBeInTheDocument();

    // One candle at a time updates the status.
    await user.click(screen.getByRole('button', { name: 'Candle 1 of 5: lit — press to blow out' }));
    expect(screen.getByRole('group', { name: 'Birthday cake with 4 of 5 candles lit' })).toBeInTheDocument();
    expect(screen.getByText('4 candles to go…')).toBeInTheDocument();
    expect(confettiMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Blow out all candles' }));
    expect(screen.getByRole('group', { name: 'Birthday cake with 0 of 5 candles lit' })).toBeInTheDocument();
    expect(screen.getByText('Wish made')).toBeInTheDocument();
    expect(screen.getByText('Wish made. Now let’s make it come true.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Blow out all candles' })).not.toBeInTheDocument();

    await waitFor(() => expect(confettiMock).toHaveBeenCalledTimes(2));
    expect(confettiMock).toHaveBeenCalledWith(
      expect.objectContaining({ particleCount: 70, disableForReducedMotion: true }),
    );

    await user.click(screen.getByRole('button', { name: 'Light them again' }));
    expect(screen.getByRole('group', { name: 'Birthday cake with 5 of 5 candles lit' })).toBeInTheDocument();
    expect(screen.queryByText('Wish made')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Blow out all candles' })).toBeInTheDocument();
  });

  it('opens the gallery lightbox, navigates with buttons and keys, and restores focus on close', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience();
    renderExperience(experience);
    await begin(user);

    const firstPhoto = screen.getByRole('button', { name: 'View photo 1 of 2: Golden hour by the pier' });
    const secondPhoto = screen.getByRole('button', { name: 'View photo 2 of 2: Sunday pancakes' });
    expect(secondPhoto).toBeInTheDocument();

    await user.click(firstPhoto);
    let dialog = screen.getByRole('dialog', { name: 'Photo viewer: photo 1 of 2' });
    expect(within(dialog).getByText('Photo 1 of 2')).toBeInTheDocument();
    expect(within(dialog).getByRole('img', { name: 'Golden hour by the pier' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Previous photo' })).toBeDisabled();
    const closeButton = within(dialog).getByRole('button', { name: 'Close photo viewer' });
    expect(closeButton).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Next photo' }));
    dialog = screen.getByRole('dialog', { name: 'Photo viewer: photo 2 of 2' });
    expect(within(dialog).getByText('Photo 2 of 2')).toBeInTheDocument();
    expect(within(dialog).getByRole('img', { name: 'Sunday pancakes' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Next photo' })).toBeDisabled();

    await user.click(within(dialog).getByRole('button', { name: 'Previous photo' }));
    expect(screen.getByRole('dialog', { name: 'Photo viewer: photo 1 of 2' })).toBeInTheDocument();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('dialog', { name: 'Photo viewer: photo 2 of 2' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(firstPhoto).toHaveFocus());
  });

  it('plays and pauses the voice note only on request and ducks the music', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience();
    const { container } = renderExperience(experience);
    await begin(user);

    const music = container.querySelector<HTMLAudioElement>('audio[aria-label="Background music: Our song"]')!;
    const voice = container.querySelector<HTMLAudioElement>('audio[aria-label="Voice message: voice-note.webm"]')!;
    expect(voice.paused).toBe(true);
    expect(voice.getAttribute('preload')).toBe('metadata');
    expect(screen.getByRole('button', { name: 'Play voice message' })).toBeInTheDocument();
    expect(music.volume).toBeCloseTo(0.5, 2);

    await user.click(screen.getByRole('button', { name: 'Play voice message' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Pause voice message' })).toBeInTheDocument(),
    );
    expect(voice.paused).toBe(false);
    await waitFor(() => expect(music.volume).toBeCloseTo(0.5 * 0.22, 2));

    await user.click(screen.getByRole('button', { name: 'Pause voice message' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Play voice message' })).toBeInTheDocument(),
    );
    expect(voice.paused).toBe(true);
    await waitFor(() => expect(music.volume).toBeCloseTo(0.5, 2));
  });

  it('replays from the beginning and stops audio and resets the stage', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience();
    renderExperience(experience);
    await begin(user);

    const music = screen.getByRole('button', { name: 'Play background music' });
    await user.click(music);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Pause background music' })).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Open the envelope' }));
    expect(screen.getByText(/A whole day made for celebrating you/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Replay from the beginning' }));
    expect(screen.getByRole('button', { name: /open your surprise/i })).toBeInTheDocument();
    expect(screen.queryByRole('main')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /background music/i })).not.toBeInTheDocument();
  });
});

describe('PublicExperience modes and reduced motion', () => {
  it('renders the closing credit as a link on live pages and plain text in preview', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience();

    const live = renderExperience(experience, 'live');
    await begin(user);
    expect(screen.getByRole('link', { name: 'Made with Dearly' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'One more burst of confetti' })).toBeInTheDocument();
    live.unmount();

    renderExperience(experience, 'preview');
    await begin(user);
    expect(screen.queryByRole('link', { name: 'Made with Dearly' })).not.toBeInTheDocument();
    expect(screen.getByText('Made with Dearly')).toBeInTheDocument();
    // Preview never fires celebratory confetti or offers the confetti button.
    expect(screen.queryByRole('button', { name: 'One more burst of confetti' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Blow out all candles' }));
    expect(screen.getByText('Wish made')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'One more burst of confetti' })).not.toBeInTheDocument());
    expect(confettiMock).not.toHaveBeenCalled();
  });

  it('honours the minimal-motion theme by disabling confetti and celebration controls', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience();
    experience.page.theme = { ...experience.page.theme, motion: 'minimal' };
    const { container } = renderExperience(experience, 'live');
    expect(container.querySelector('.dearly-experience')).toHaveAttribute('data-motion', 'minimal');

    await begin(user);
    expect(screen.queryByRole('button', { name: 'One more burst of confetti' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Blow out all candles' }));
    expect(screen.getByText('Wish made')).toBeInTheDocument();
    expect(confettiMock).not.toHaveBeenCalled();
  });
});

describe('PublicExperience graceful fallbacks', () => {
  it('hides music and explains missing audio or photos instead of breaking', async () => {
    const user = userEvent.setup();
    const { experience } = buildExperience({ withAudio: false });
    const { container } = renderExperience(experience);
    await begin(user);

    expect(screen.queryByRole('button', { name: /background music/i })).not.toBeInTheDocument();
    expect(container.querySelector('audio[aria-label^="Background music"]')).toBeNull();
    expect(screen.getByText('The voice note isn’t here yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Play voice message' })).not.toBeInTheDocument();
    // Photos still render even without audio.
    expect(screen.getByRole('button', { name: 'View photo 1 of 2: Golden hour by the pier' })).toBeInTheDocument();
  });

  it('shows helpful empty states when the creator has not added photos or sections yet', async () => {
    const user = userEvent.setup();
    const { page } = buildExperience({ withAudio: false });
    const noGallery = buildPublicExperienceFromView({
      ...page,
      media: [],
      settings: { voiceMediaId: null, musicMediaId: null, musicTitle: null, musicVolume: 0.55 },
    });
    const first = renderExperience(noGallery);
    await begin(user);
    expect(screen.getByText('Photos are being picked')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Birthday cake with 5 of 5 candles lit' })).toBeInTheDocument();
    first.unmount();

    const empty = { ...noGallery, sections: [] };
    renderExperience(empty);
    await begin(user);
    expect(screen.getByText('This celebration is still being put together — check back soon.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to the cover' }));
    expect(screen.getByRole('button', { name: /open your surprise/i })).toBeInTheDocument();
  });
});
