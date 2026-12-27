import type { SectionMeta, SectionType } from './types';

export const SECTION_META: Record<SectionType, SectionMeta> = {
  opening: {
    label: 'Opening note',
    description: 'The first words they read after opening the cover.',
  },
  gift: {
    label: 'Envelope surprise',
    description: 'An interactive envelope with a message tucked inside.',
  },
  cake: {
    label: 'Cake & candles',
    description: 'A cake to blow out, with a wish waiting underneath.',
  },
  gallery: {
    label: 'Photo gallery',
    description: 'Your favorite moments, arranged like a scrapbook.',
  },
  voice: {
    label: 'Voice message',
    description: 'A personal audio note with its own player.',
  },
  letter: {
    label: 'Birthday letter',
    description: 'A longer, heartfelt letter on stationery.',
  },
  closing: {
    label: 'Closing moment',
    description: 'A final toast, signature, and a way to replay it all.',
  },
};

export const SECTION_ORDER: SectionType[] = [
  'opening',
  'gift',
  'cake',
  'gallery',
  'voice',
  'letter',
  'closing',
];
