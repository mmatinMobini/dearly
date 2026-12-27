export const APP_NAME = 'Dearly';
export const APP_TAGLINE = 'Birthday experiences, made with care.';

export const LIMITS = {
  titleMax: 120,
  recipientNameMax: 80,
  relationshipMax: 40,
  captionMax: 240,
  displayNameMax: 60,
  musicTitleMax: 80,
  passwordMin: 8,
} as const;

export const MEDIA_LIMITS = {
  imageInputBytes: 15 * 1024 * 1024,
  imageOutputBytes: 5 * 1024 * 1024,
  audioBytes: 25 * 1024 * 1024,
  imageMaxDimension: 2000,
  optimizeTriggerBytes: 900 * 1024,
  optimizeTriggerDimension: 1800,
  imageQuality: 0.86,
  signedUrlExpirySeconds: 6 * 60 * 60,
  maxGalleryImages: 30,
} as const;

export const STORAGE_BUCKET = 'birthday-media';
export const LOCAL_DB_KEY = 'dearly.local.db.v1';
export const LOCAL_SESSION_KEY = 'dearly.local.session.v1';
export const LOCAL_RESET_KEY = 'dearly.local.reset.v1';
export const UI_THEME_STORAGE_KEY = 'dearly-ui-theme';
export const DEMO_EMAIL = 'demo@dearly.app';
export const DEMO_PASSWORD = 'dearly-demo';

export const RELATIONSHIP_SUGGESTIONS = [
  'Partner',
  'Best friend',
  'Friend',
  'Mom',
  'Dad',
  'Sister',
  'Brother',
  'Daughter',
  'Son',
  'Grandparent',
  'Colleague',
  'Someone special',
] as const;
