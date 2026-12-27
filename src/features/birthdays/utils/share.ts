/** Absolute share URL for a published page. Uses the current origin so previews work on any host. */
export function buildShareUrl(shareToken: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/b/${shareToken}`;
}

export const STATUS_LABEL = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
} as const;
