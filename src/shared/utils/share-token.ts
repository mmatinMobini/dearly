export const SHARE_TOKEN_BYTES = 18;
export const SHARE_TOKEN_LENGTH = 24;
const SHARE_TOKEN_RE = /^[A-Za-z0-9_-]{24}$/;

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/**
 * Generate a 144-bit URL-safe share token using the platform CSPRNG.
 * Never derive share tokens from sequential IDs or personal information.
 */
export function generateShareToken(byteLength: number = SHARE_TOKEN_BYTES): string {
  if (byteLength < 16) {
    throw new Error('Share tokens must contain at least 128 bits of entropy.');
  }
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export function isValidShareToken(value: string | null | undefined): value is string {
  return typeof value === 'string' && SHARE_TOKEN_RE.test(value);
}
