import { defaultSectionConfig } from '@/features/birthdays/model/defaults';
import { SECTION_ORDER } from '@/features/birthdays/model/section-meta';
import type {
  ActivityEvent,
  BirthdayPage,
  BirthdaySection,
  BirthdaySettings,
  MediaAsset,
  SectionConfigMap,
  SectionType,
} from '@/features/birthdays/model/types';
import { DEFAULT_SETTINGS } from '@/features/birthdays/model/defaults';
import { getThemePreset } from '@/features/themes/model/presets';
import { createId } from '@/shared/lib/id';
import { generateShareToken } from '@/shared/utils/share-token';
import { readDb, writeDb } from './db';
import type { MockMediaStorage } from './mock-storage';

type SectionOverrides = {
  [K in SectionType]?: Partial<SectionConfigMap[K]>;
};

interface SeedFile {
  path: string;
  blob: Blob;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function toDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function birthdayDateFor(daysFromToday: number, age: number, now: Date): string {
  const target = addDays(now, daysFromToday);
  const birthYear = target.getFullYear() - age;
  const lastDay = new Date(birthYear, target.getMonth() + 1, 0).getDate();
  const clamped = new Date(birthYear, target.getMonth(), Math.min(target.getDate(), lastDay));
  return toDateOnly(clamped);
}

function isoDaysAgo(now: Date, days: number, hourOffset = 0): string {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  date.setHours(Math.max(0, 18 - hourOffset), 24, 0, 0);
  return date.toISOString();
}

/* ------------------------------------------------------------------ */
/* Illustrations (SVG) for the local demo gallery                      */
/* ------------------------------------------------------------------ */

function svgScene(inner: string, background: readonly [string, string], width = 1200, height = 900): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${background[0]}"/><stop offset="1" stop-color="${background[1]}"/></linearGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.06"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#sky)"/>
  ${inner}
</svg>`;
}

const ILLUSTRATIONS: Record<string, () => string> = {
  sunset: () =>
    svgScene(
      `<circle cx="820" cy="300" r="150" fill="#FFE2A8" opacity="0.95"/>
       <circle cx="820" cy="300" r="210" fill="#FFE2A8" opacity="0.28"/>
       <path d="M0 620 C 220 500, 360 560, 560 610 S 940 560, 1200 640 L1200 900 L0 900 Z" fill="#8C4A38"/>
       <path d="M0 700 C 260 620, 480 690, 720 680 S 1040 640, 1200 700 L1200 900 L0 900 Z" fill="#5E2F2A"/>
       <path d="M0 790 C 300 740, 560 810, 860 770 S 1080 760, 1200 790 L1200 900 L0 900 Z" fill="#3A1E1F"/>
       <g stroke="#4A2A26" stroke-width="7" fill="none" stroke-linecap="round">
         <path d="M240 250 q 24 -22 48 0 q 24 -22 48 0"/><path d="M330 210 q 16 -15 32 0 q 16 -15 32 0"/><path d="M160 300 q 13 -12 26 0 q 13 -12 26 0"/>
       </g>`,
      ['#F6BE8E', '#E28262'],
    ),
  blooms: () =>
    svgScene(
      `<rect width="1200" height="900" fill="#F8EEE3" opacity="0.35"/>
       <g fill="none" stroke="#4E6B4A" stroke-width="10" stroke-linecap="round">
         <path d="M430 900 C 440 680, 400 560, 450 380"/><path d="M600 900 C 590 700, 640 520, 610 300"/><path d="M780 900 C 760 720, 820 600, 790 430"/>
       </g>
       <g fill="#5F7F58">
         <ellipse cx="370" cy="640" rx="90" ry="34" transform="rotate(-28 370 640)"/><ellipse cx="700" cy="690" rx="95" ry="36" transform="rotate(24 700 690)"/><ellipse cx="880" cy="650" rx="84" ry="30" transform="rotate(-34 880 650)"/><ellipse cx="500" cy="520" rx="76" ry="28" transform="rotate(32 500 520)"/>
       </g>
       <g>
         ${[[450, 360, 76, '#E8A0A0'], [610, 280, 94, '#F3C77B'], [790, 410, 70, '#E8A0A0']]
           .map(
             ([cx, cy, r, color]) =>
               `<g transform="translate(${cx} ${cy})">${Array.from({ length: 8 }, (_, i) => `<ellipse cx="0" cy="${-Number(r) * 0.72}" rx="${Number(r) * 0.34}" ry="${Number(r) * 0.66}" fill="${color}" transform="rotate(${i * 45})"/>`).join('')}<circle r="${Number(r) * 0.34}" fill="#B9853F"/></g>`,
           )
           .join('')}
       </g>
       <circle cx="200" cy="180" r="120" fill="#F3C77B" opacity="0.3"/><circle cx="1040" cy="160" r="90" fill="#E8A0A0" opacity="0.28"/>`,
      ['#FBEFE3', '#F2D9C4'],
    ),
  night: () =>
    svgScene(
      `<circle cx="870" cy="230" r="112" fill="#F7E6B8"/><circle cx="820" cy="200" r="108" fill="#141931"/>
       ${Array.from({ length: 38 }, (_, i) => {
         const x = (i * 197) % 1180 + 10;
         const y = (i * 97) % 470 + 20;
         const r = (i % 4) + 1.6;
         return `<circle cx="${x}" cy="${y}" r="${r}" fill="#F7E6B8" opacity="${0.35 + (i % 5) * 0.12}"/>`;
       }).join('')}
       <path d="M0 680 C 240 590, 440 650, 640 660 S 980 590, 1200 690 L1200 900 L0 900 Z" fill="#1E2746"/>
       <path d="M0 770 C 280 700, 520 760, 760 760 S 1060 720, 1200 760 L1200 900 L0 900 Z" fill="#0D1123"/>
       <g fill="#E9B96E"><circle cx="250" cy="735" r="6"/><circle cx="420" cy="710" r="5"/><circle cx="900" cy="730" r="7"/></g>`,
      ['#232A4D', '#3A3560'],
    ),
  confetti: () =>
    svgScene(
      `<circle cx="600" cy="450" r="220" fill="#FFF7EE" opacity="0.8"/>
       ${Array.from({ length: 46 }, (_, i) => {
         const x = (i * 263) % 1140 + 30;
         const y = (i * 149) % 840 + 30;
         const rotate = (i * 37) % 180;
         const colors = ['#D9624A', '#E8B04B', '#5E8A6E', '#D98B9A', '#465A8A'];
         const color = colors[i % colors.length];
         if (i % 3 === 0) return `<rect x="${x}" y="${y}" width="34" height="14" rx="5" fill="${color}" transform="rotate(${rotate} ${x} ${y})" opacity="0.9"/>`;
         if (i % 3 === 1) return `<circle cx="${x}" cy="${y}" r="11" fill="${color}" opacity="0.85"/>`;
         return `<path d="M${x} ${y} q 26 -30 54 0 q -28 26 -54 0" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" transform="rotate(${rotate} ${x} ${y})"/>`;
       }).join('')}`,
      ['#FFF4E6', '#FBE2D2'],
    ),
  window: () =>
    svgScene(
      `<rect x="250" y="110" width="700" height="560" rx="20" fill="#F7D9A8"/>
       <rect x="250" y="110" width="700" height="560" rx="20" fill="none" stroke="#FDF6EC" stroke-width="26"/>
       <line x1="600" y1="110" x2="600" y2="670" stroke="#FDF6EC" stroke-width="22"/><line x1="250" y1="390" x2="950" y2="390" stroke="#FDF6EC" stroke-width="22"/>
       <circle cx="440" cy="250" r="86" fill="#F2B36B" opacity="0.65"/>
       <path d="M0 760 L1200 760 L1200 900 L0 900 Z" fill="#D9B99B"/>
       <g><path d="M760 760 C 750 640, 800 560, 760 470" fill="none" stroke="#4F6B4B" stroke-width="13" stroke-linecap="round"/>
       <ellipse cx="690" cy="580" rx="86" ry="34" fill="#5E8260" transform="rotate(-28 690 580)"/><ellipse cx="840" cy="540" rx="88" ry="36" fill="#4F7354" transform="rotate(26 840 540)"/><ellipse cx="790" cy="450" rx="70" ry="30" fill="#6E9470" transform="rotate(-8 790 450)"/>
       <path d="M690 760 L710 668 L830 668 L850 760 Z" fill="#B8563F"/></g>`,
      ['#F6E4CE', '#EAD0B2'],
    ),
  cake: () =>
    svgScene(
      `<rect x="0" y="700" width="1200" height="200" fill="#F1D4C0"/>
       <ellipse cx="600" cy="720" rx="340" ry="42" fill="#D8B39A" opacity="0.6"/>
       <rect x="360" y="520" width="480" height="190" rx="30" fill="#FFF1DE"/>
       <rect x="360" y="520" width="480" height="58" rx="28" fill="#D97257"/>
       <rect x="410" y="410" width="380" height="130" rx="26" fill="#F8D8C6"/>
       <rect x="410" y="410" width="380" height="46" rx="22" fill="#B4503A"/>
       ${Array.from({ length: 5 }, (_, i) => {
         const x = 470 + i * 65;
         return `<rect x="${x - 6}" y="332" width="12" height="82" rx="5" fill="#F6E6C9"/><path d="M${x} 300 C ${x + 22} 326, ${x + 14} 348, ${x} 348 C ${x - 14} 348, ${x - 22} 326, ${x} 300 Z" fill="#F2A33B"/><circle cx="${x}" cy="320" r="6" fill="#FFE08A"/>`;
       }).join('')}
       <g fill="#B4503A">${[[420, 620], [500, 655], [700, 630], [800, 660], [610, 640]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8"/>`).join('')}</g>`,
      ['#FBE9DC', '#F3D3C0'],
    ),
  picnic: () =>
    svgScene(
      `<rect width="1200" height="900" fill="#F4E6C8" opacity="0.4"/>
       <path d="M0 560 C 260 500, 400 560, 620 540 S 980 500, 1200 560 L1200 900 L0 900 Z" fill="#9FB58A"/>
       <path d="M0 660 C 300 610, 520 680, 780 640 S 1040 630, 1200 670 L1200 900 L0 900 Z" fill="#7F9A70"/>
       <g transform="rotate(-8 600 650)">
         <rect x="310" y="520" width="580" height="260" rx="18" fill="#FBF1E2"/>
         ${Array.from({ length: 6 }, (_, i) => `<rect x="${310 + i * 96}" y="520" width="46" height="260" fill="#E7B6A6" opacity="0.65"/>`).join('')}
         ${Array.from({ length: 3 }, (_, i) => `<rect x="310" y="${520 + i * 86}" width="580" height="38" fill="#E7B6A6" opacity="0.65"/>`).join('')}
       </g>
       <circle cx="420" cy="500" r="52" fill="#FFF7EA"/><circle cx="420" cy="500" r="28" fill="#E8B04B"/>
       <circle cx="800" cy="520" r="46" fill="#D9624A"/><circle cx="760" cy="590" r="38" fill="#F4C05B"/>
       <g fill="#F7E6B8"><circle cx="950" cy="210" r="92" opacity="0.8"/></g>`,
      ['#DFE9F2', '#C8D9E8'],
    ),
};

const ILLUSTRATION_PALETTES: Record<string, [string, string]> = {
  sunset: ['#F6BE8E', '#E28262'],
  blooms: ['#FBEFE3', '#F2D9C4'],
  night: ['#232A4D', '#3A3560'],
  confetti: ['#FFF4E6', '#FBE2D2'],
  window: ['#F6E4CE', '#EAD0B2'],
  cake: ['#FBE9DC', '#F3D3C0'],
  picnic: ['#DFE9F2', '#C8D9E8'],
};

function makeIllustrationBlob(variant: string): Blob {
  const factory = ILLUSTRATIONS[variant] ?? ILLUSTRATIONS.sunset!;
  const palette = ILLUSTRATION_PALETTES[variant] ?? ILLUSTRATION_PALETTES.sunset!;
  // The theme gradient ids are identical across scenes; color overrides keep each distinct.
  const svg = factory().replace('#F6BE8E', palette[0]).replace('#E28262', palette[1]);
  return new Blob([svg], { type: 'image/svg+xml' });
}

/* ------------------------------------------------------------------ */
/* Synthesized WAV melodies for the local demo                         */
/* ------------------------------------------------------------------ */

interface Note {
  freq: number;
  start: number;
  duration: number;
  gain?: number;
}

function renderMelody(notes: Note[], totalSeconds: number, sampleRate = 22050): Blob {
  const sampleCount = Math.ceil(totalSeconds * sampleRate);
  const samples = new Float32Array(sampleCount);

  for (const note of notes) {
    const startIndex = Math.floor(note.start * sampleRate);
    const endIndex = Math.min(sampleCount, Math.floor((note.start + note.duration) * sampleRate));
    for (let i = startIndex; i < endIndex; i += 1) {
      const t = (i - startIndex) / sampleRate;
      const attack = Math.min(1, t / 0.015);
      const release = Math.max(0, 1 - t / note.duration);
      const envelope = attack * Math.exp(-t * 2.1) * release;
      const w = 2 * Math.PI * note.freq * t;
      const wave = Math.sin(w) + 0.32 * Math.sin(2 * w) + 0.1 * Math.sin(3 * w);
      samples[i] = (samples[i] ?? 0) + envelope * (note.gain ?? 0.25) * wave;
    }
  }

  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  const scale = peak > 0 ? 0.82 / peak : 1;

  const buffer = new ArrayBuffer(44 + sampleCount * 2);
  const view = new DataView(buffer);
  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
  };
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + sampleCount * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, sampleCount * 2, true);
  for (let i = 0; i < sampleCount; i += 1) {
    const clamped = Math.max(-1, Math.min(1, (samples[i] ?? 0) * scale));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

function makeDemoMusicBlob(): Blob {
  const c5 = 523.25;
  const d5 = 587.33;
  const e5 = 659.25;
  const g5 = 783.99;
  const a5 = 880;
  const c6 = 1046.5;
  const g4 = 392;
  const sequence = [c5, e5, g5, c6, a5, g5, e5, d5, c5, e5, a5, g5, e5, d5, c5, g4];
  const notes: Note[] = sequence.map((freq, index) => ({
    freq,
    start: 0.2 + index * 0.52,
    duration: 1.9,
    gain: index % 4 === 0 ? 0.32 : 0.22,
  }));
  // A soft lower harmony every other bar.
  for (let bar = 0; bar < 4; bar += 1) {
    notes.push({ freq: [261.63, 220, 174.61, 196][bar]!, start: 0.2 + bar * 2.08, duration: 2.4, gain: 0.14 });
  }
  return renderMelody(notes, 9.2);
}

function makeDemoVoiceBlob(): Blob {
  const notes: Note[] = [
    { freq: 392, start: 0.15, duration: 1.4, gain: 0.3 },
    { freq: 523.25, start: 0.75, duration: 1.3, gain: 0.28 },
    { freq: 659.25, start: 1.35, duration: 1.4, gain: 0.28 },
    { freq: 783.99, start: 2.0, duration: 1.7, gain: 0.3 },
    { freq: 659.25, start: 2.8, duration: 1.4, gain: 0.24 },
    { freq: 523.25, start: 3.5, duration: 1.6, gain: 0.28 },
    { freq: 392, start: 4.3, duration: 2.0, gain: 0.26 },
  ];
  return renderMelody(notes, 6.4);
}

/* ------------------------------------------------------------------ */
/* Seed pages                                                          */
/* ------------------------------------------------------------------ */

function buildSeedSections(pageId: string, recipientName: string, overrides: SectionOverrides): BirthdaySection[] {
  return SECTION_ORDER.map((type, index) => {
    const base = defaultSectionConfig(type, recipientName);
    const override = overrides[type] as Partial<SectionConfigMap[typeof type]> | undefined;
    return {
      id: createId(),
      pageId,
      type,
      visible: true,
      order: index,
      config: { ...base, ...(override ?? {}) },
    } as BirthdaySection;
  });
}

interface SeedPageSpec {
  title: string;
  recipientName: string;
  relationship: string;
  age: number;
  daysFromToday: number;
  status: BirthdayPage['status'];
  themeId: string;
  createdDaysAgo: number;
  updatedDaysAgo: number;
  publishedDaysAgo?: number;
  gallery: Array<{ variant: string; caption: string; width?: number; height?: number }>;
  music?: { title: string };
  voice?: { fileLabel: string };
  overrides: SectionOverrides;
  settings?: Partial<BirthdaySettings>;
}

async function buildSeedPage(
  ownerId: string,
  spec: SeedPageSpec,
  now: Date,
  files: SeedFile[],
): Promise<BirthdayPage> {
  const pageId = createId();
  const media: MediaAsset[] = [];
  const createdAt = isoDaysAgo(now, spec.createdDaysAgo, 2);
  const updatedAt = isoDaysAgo(now, spec.updatedDaysAgo, 0);

  spec.gallery.forEach((image, index) => {
    const assetId = createId();
    const path = `${ownerId}/${pageId}/${assetId}.svg`;
    files.push({ path, blob: makeIllustrationBlob(image.variant) });
    media.push({
      id: assetId,
      pageId,
      kind: 'image',
      storagePath: path,
      mimeType: 'image/svg+xml',
      fileName: `${image.variant}.svg`,
      sizeBytes: 4200 + index * 137,
      width: image.width ?? 1200,
      height: image.height ?? 900,
      durationSeconds: null,
      caption: image.caption,
      order: index,
      createdAt,
    });
  });

  let voiceMediaId: string | null = null;
  if (spec.voice) {
    const assetId = createId();
    const path = `${ownerId}/${pageId}/${assetId}.wav`;
    files.push({ path, blob: makeDemoVoiceBlob() });
    media.push({
      id: assetId,
      pageId,
      kind: 'audio',
      storagePath: path,
      mimeType: 'audio/wav',
      fileName: spec.voice.fileLabel,
      sizeBytes: 6.4 * 22050 * 2 + 44,
      width: null,
      height: null,
      durationSeconds: 6.4,
      caption: '',
      order: 0,
      createdAt,
    });
    voiceMediaId = assetId;
  }

  let musicMediaId: string | null = null;
  if (spec.music) {
    const assetId = createId();
    const path = `${ownerId}/${pageId}/${assetId}.wav`;
    files.push({ path, blob: makeDemoMusicBlob() });
    media.push({
      id: assetId,
      pageId,
      kind: 'audio',
      storagePath: path,
      mimeType: 'audio/wav',
      fileName: 'golden-hour-music-box.wav',
      sizeBytes: 9.2 * 22050 * 2 + 44,
      width: null,
      height: null,
      durationSeconds: 9.2,
      caption: '',
      order: 1,
      createdAt,
    });
    musicMediaId = assetId;
  }

  const sections = buildSeedSections(pageId, spec.recipientName, spec.overrides);

  return {
    id: pageId,
    ownerId,
    title: spec.title,
    recipientName: spec.recipientName,
    relationship: spec.relationship,
    birthdayDate: birthdayDateFor(spec.daysFromToday, spec.age, now),
    shareToken: generateShareToken(),
    status: spec.status,
    theme: { ...(getThemePreset(spec.themeId)?.theme ?? getThemePreset('blush-letter')!.theme) },
    settings: {
      ...DEFAULT_SETTINGS,
      voiceMediaId,
      musicMediaId,
      musicTitle: spec.music?.title ?? null,
      ...(spec.settings ?? {}),
    },
    sections,
    media,
    publishedAt: spec.status === 'published' ? isoDaysAgo(now, spec.publishedDaysAgo ?? 3, 1) : null,
    createdAt,
    updatedAt,
  };
}

function demoPageSpecs(): SeedPageSpec[] {
  return [
    {
      title: 'Maya’s Golden Hour',
      recipientName: 'Maya',
      relationship: 'Partner',
      age: 29,
      daysFromToday: 9,
      status: 'published',
      themeId: 'golden-hour',
      createdDaysAgo: 6,
      updatedDaysAgo: 1,
      publishedDaysAgo: 2,
      music: { title: 'Golden hour — a little music-box tune' },
      voice: { fileLabel: 'maya-birthday-note.wav' },
      gallery: [
        { variant: 'sunset', caption: 'That evening on the rooftop when neither of us wanted to go home.' },
        { variant: 'window', caption: 'Slow Sunday mornings and your plants taking over the windowsill.' },
        { variant: 'picnic', caption: 'The picnic where the ants won, but the sandwiches were worth it.' },
        { variant: 'blooms', caption: 'The flowers you said you didn’t need — and then kept for three weeks.' },
        { variant: 'confetti', caption: 'Your birthday last year. You laughed at the terrible party hats.' },
        { variant: 'night', caption: 'Walking home under every star in the city.' },
      ],
      overrides: {
        opening: {
          eyebrow: 'For Maya, on her golden day',
          title: 'Happy birthday, my favorite person.',
          message:
            'The calendar catches up with how I feel every day: lucky. Lucky that I get to love you, laugh with you, and watch you become more yourself every year.',
        },
        gift: {
          title: 'Something for you',
          prompt: 'A small surprise, wrapped in pixels.',
          revealMessage:
            'I was going to write something profound, but honestly? I just hope this year is gentle with you — and full of moments that make you laugh until you can’t breathe. I’m so proud of you, Maya.',
        },
        cake: {
          title: 'Make a wish, Maya',
          subtitle: 'Twenty-nine looks good on you. Close your eyes and blow out the candles.',
          candleCount: 6,
          wishMessage: 'Wish made. I’ll be right here cheering it on.',
        },
        gallery: {
          title: 'The golden hours',
          subtitle: 'Every ordinary evening that somehow turned into a favorite memory.',
        },
        voice: {
          title: 'Press play, close your eyes',
          subtitle: 'A little melody I put together just for you.',
        },
        letter: {
          title: 'A letter for your new year',
          salutation: 'My dearest Maya,',
          body: 'I keep thinking about how many versions of you I’ve been lucky enough to know — and how each one is my favorite so far.\n\nYou make ordinary things feel like occasions. A Tuesday dinner. A long drive with no destination. A song you insist I have to hear right now. Nobody notices the small beautiful things the way you do.\n\nSo here’s my wish for twenty-nine: that you get back even a fraction of the light you give everyone else. That you take the trip, buy the flowers, dance badly, and say yes to whatever makes your eyes light up.\n\nI can’t wait to watch what this year makes of you.',
          signoff: 'All my love, always,',
        },
        closing: {
          title: 'Here’s to you, Maya.',
          message: 'Happy birthday. Wherever this year takes you, I’m glad I get a front-row seat.',
          signature: 'With all my heart',
        },
      },
    },
    {
      title: 'Noah Turns Thirty',
      recipientName: 'Noah',
      relationship: 'Best friend',
      age: 30,
      daysFromToday: 23,
      status: 'draft',
      themeId: 'midnight-toast',
      createdDaysAgo: 2,
      updatedDaysAgo: 0,
      gallery: [
        { variant: 'night', caption: 'The road trip where we got spectacularly lost.' },
        { variant: 'picnic', caption: 'Park bench lunches, rain or shine.' },
        { variant: 'confetti', caption: 'New Year’s Eve, 2019. You swore you wouldn’t stay up.' },
      ],
      settings: { musicVolume: 0.55 },
      overrides: {
        opening: {
          eyebrow: 'Noah. Thirty. Finally.',
          title: 'Happy birthday, old friend.',
          message:
            'Three decades of being the person who makes everything more fun. I’m still working on the rest of this page — but I couldn’t let the day get close without starting it.',
        },
        gallery: { title: 'Us, through the years', subtitle: 'Evidence that we have always been like this.' },
        voice: { title: 'A note in my voice', subtitle: 'Add a voice note from the wizard or studio.' },
        letter: {
          title: 'A letter for thirty',
          salutation: 'Dear Noah,',
          body: 'Thirty feels like a big number until I remember it’s just you, with slightly better jokes.\n\nI’m still writing this one. Come back soon.',
          signoff: 'Always your friend,',
        },
        closing: { title: 'Thirty and thriving.', message: 'Here’s to the next decade of questionable decisions and excellent stories.', signature: 'Cheers' },
      },
    },
    {
      title: 'Mom’s Garden Party',
      recipientName: 'Elena',
      relationship: 'Mom',
      age: 58,
      daysFromToday: 0,
      status: 'published',
      themeId: 'garden-party',
      createdDaysAgo: 12,
      updatedDaysAgo: 3,
      publishedDaysAgo: 4,
      music: { title: 'Sunday morning in the garden' },
      voice: { fileLabel: 'for-mom.wav' },
      gallery: [
        { variant: 'blooms', caption: 'Your garden, which you insist is “nothing special.”' },
        { variant: 'window', caption: 'Kitchen-window herbs and your famous basil.' },
        { variant: 'picnic', caption: 'The summer picnic you planned down to the napkins.' },
        { variant: 'cake', caption: 'Every birthday cake you’ve ever made look effortless.' },
      ],
      overrides: {
        opening: {
          eyebrow: 'Happy birthday, Mom',
          title: 'Today is all yours.',
          message:
            'You’ve spent a lifetime making everyone else’s days brighter. Today, we get to celebrate you — your warmth, your laugh, and the way home always means you.',
        },
        gift: {
          title: 'A little something',
          prompt: 'Open when you’re ready…',
          revealMessage:
            'Thank you for every meal, every long phone call, and every time you knew what to say before I did. We love you more than any words on a page could say.',
        },
        cake: {
          title: 'Make a wish, Mom',
          subtitle: 'The candles are lit. The kettle’s on. Blow them out.',
          candleCount: 5,
          wishMessage: 'Whatever you wished for, we hope it’s already on its way.',
        },
        gallery: { title: 'From your garden (and ours)', subtitle: 'A few of the things that grew because of you.' },
        voice: { title: 'Listen with a cup of tea', subtitle: 'A little tune for your morning.' },
        letter: {
          title: 'Thank you, Mom',
          salutation: 'Dear Mom,',
          body: 'You taught me that the best things in life are rarely loud. A pot of soup. Fresh flowers on the table. A phone call just to check in.\n\nThank you for being our soft place to land, and for showing us what patience and kindness look like in practice. Every good thing I know about how to love people, I learned from watching you.\n\nWe hope today is slow and sunny, and that you feel every bit as loved as you make us feel.',
          signoff: 'With so much love,',
        },
        closing: { title: 'We love you, Mom.', message: 'Happy birthday. Save us a slice of cake.', signature: 'Your family, always' },
      },
    },
    {
      title: 'Theo’s Peach Soda Summer',
      recipientName: 'Theo',
      relationship: 'Brother',
      age: 24,
      daysFromToday: 45,
      status: 'archived',
      themeId: 'peach-soda',
      createdDaysAgo: 60,
      updatedDaysAgo: 30,
      gallery: [
        { variant: 'confetti', caption: 'An older birthday, archived for nostalgia.' },
        { variant: 'sunset', caption: 'Last summer’s road trip.' },
      ],
      overrides: {
        opening: {
          eyebrow: 'For Theo',
          title: 'Happy birthday, little brother.',
          message: 'An older draft we archived after the celebration. Restore it any time to start planning the next one.',
        },
        voice: { title: 'Voice message', subtitle: 'No recording attached.' },
      },
    },
  ];
}

/**
 * Create the local demo workspace once per browser. Uses deterministic-ish generated
 * media stored in IndexedDB, so the demo is self-contained and works offline.
 */
export async function seedDemoWorkspace(ownerId: string, storage: MockMediaStorage): Promise<void> {
  const existing = readDb();
  if (existing.pages.some((page) => page.ownerId === ownerId)) return;

  const now = new Date();
  const files: SeedFile[] = [];
  const pages: BirthdayPage[] = [];

  for (const spec of demoPageSpecs()) {
    const page = await buildSeedPage(ownerId, spec, now, files);
    pages.push(page);
  }

  for (const file of files) {
    await storage.put(file.path, file.blob, file.blob.type);
  }

  const activities: ActivityEvent[] = [];
  const pushActivity = (
    page: BirthdayPage,
    type: ActivityEvent['type'],
    message: string,
    createdAt: string,
  ) => {
    activities.push({
      id: createId(),
      ownerId,
      birthdayPageId: page.id,
      type,
      message,
      createdAt,
    });
  };

  pages.forEach((page, index) => {
    pushActivity(page, 'created', `Created “${page.title}”`, page.createdAt);
    if (page.status === 'published' && page.publishedAt) {
      pushActivity(page, 'published', `Published “${page.title}”`, page.publishedAt);
    }
    if (page.status === 'archived') {
      pushActivity(page, 'archived', `Archived “${page.title}”`, isoDaysAgo(now, 30, index));
    }
  });

  const db = readDb();
  db.pages.push(...pages);
  db.activities.push(...activities);
  writeDb(db);
}
