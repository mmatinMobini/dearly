export const WIZARD_STEP_COUNT = 9;

export interface WizardStepMeta {
  number: number;
  key:
    | 'recipient'
    | 'details'
    | 'theme'
    | 'photos'
    | 'voice'
    | 'music'
    | 'message'
    | 'preview'
    | 'publish';
  short: string;
  title: string;
  blurb: string;
}

export const WIZARD_STEPS: WizardStepMeta[] = [
  {
    number: 1,
    key: 'recipient',
    short: 'Recipient',
    title: 'Who is this birthday for?',
    blurb: 'Start with the person at the center of it all. You can change these details later in the studio.',
  },
  {
    number: 2,
    key: 'details',
    short: 'Details',
    title: 'Name the celebration',
    blurb: 'Give it a title and add their birthday so countdowns and your calendar stay in sync.',
  },
  {
    number: 3,
    key: 'theme',
    short: 'Theme',
    title: 'Choose a look & feel',
    blurb: 'Pick a mood that fits them. Every theme can be fine-tuned with your own colors and typography.',
  },
  {
    number: 4,
    key: 'photos',
    short: 'Photos',
    title: 'Add favorite photos',
    blurb: 'A handful of moments that make you think of them. Captions can be tender, funny, or both.',
  },
  {
    number: 5,
    key: 'voice',
    short: 'Voice',
    title: 'Record a voice note',
    blurb: 'Say it out loud. A short message in your own voice is the part many people replay most.',
  },
  {
    number: 6,
    key: 'music',
    short: 'Music',
    title: 'Pick a soundtrack',
    blurb: 'Add a song or melody for the background. It never autoplays — visitors press play when they’re ready.',
  },
  {
    number: 7,
    key: 'message',
    short: 'Message',
    title: 'Write from the heart',
    blurb: 'The opening note sets the scene; the letter is where you can take your time. A few honest lines go far.',
  },
  {
    number: 8,
    key: 'preview',
    short: 'Preview',
    title: 'See it come to life',
    blurb: 'This is exactly what they’ll experience. Try the envelope, blow out the candles, and listen through.',
  },
  {
    number: 9,
    key: 'publish',
    short: 'Publish',
    title: 'Share the celebration',
    blurb: 'Publish to get a private link you can send however you like. You can unpublish at any time.',
  },
];

export function getWizardStep(number: number): WizardStepMeta {
  return WIZARD_STEPS.find((step) => step.number === number) ?? WIZARD_STEPS[0]!;
}

export function clampStep(value: number | string | null | undefined): number {
  const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : value;
  if (!parsed || !Number.isFinite(parsed)) return 1;
  return Math.min(WIZARD_STEP_COUNT, Math.max(1, Math.round(parsed)));
}
