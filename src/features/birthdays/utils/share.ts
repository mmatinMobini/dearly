import { toAbsoluteAppUrl } from '@/shared/lib/paths';

/** Absolute share URL for a published page. Uses the current origin and deployment base path so links work on any host. */
export function buildShareUrl(shareToken: string): string {
  return toAbsoluteAppUrl(`/b/${shareToken}`);
}

export const STATUS_LABEL = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
} as const;
