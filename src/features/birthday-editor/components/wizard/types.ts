import type { BirthdayPageView } from '@/features/birthdays/model/types';

export interface WizardStepProps {
  ownerId: string;
  page: BirthdayPageView;
  /** Persist a page patch, update the cached detail, and return the saved page. */
  save: (updater: (page: BirthdayPageView) => BirthdayPageView) => Promise<BirthdayPageView>;
  /** Update the cached detail without persisting (for media rows already saved server-side). */
  patchCached: (updater: (page: BirthdayPageView) => BirthdayPageView) => void;
  /** Move to the next allowed step. */
  onContinue: () => void;
  /** Move to the previous step (no-op on the first editable step of a new draft). */
  onBack: () => void;
  /** True when the previous step can be reached. */
  canGoBack: boolean;
}
