import type { BirthdayPageView, BirthdaySection } from '@/features/birthdays/model/types';
import { isValidDateOnly } from '@/shared/utils/date';

/** Minimal integrity checks required before an autosave is allowed to persist a draft. */
export function validateDraftForSave(page: BirthdayPageView): string[] {
  const issues: string[] = [];
  if (page.title.trim().length < 2) {
    issues.push('Add a title (at least 2 characters) so your draft can be saved.');
  }
  if (!page.recipientName.trim()) {
    issues.push('Add who this birthday is for so your draft can be saved.');
  }
  if (page.birthdayDate !== null && !isValidDateOnly(page.birthdayDate)) {
    issues.push('The birthday date isn’t valid. Pick a real calendar date.');
  }
  return issues;
}

/** Content completeness checks shown before publishing. Empty list means ready. */
export function validateForPublish(page: BirthdayPageView): string[] {
  const issues = validateDraftForSave(page);
  if (!page.birthdayDate) {
    issues.push('Add the birthday date so countdowns and the calendar stay accurate.');
  }
  const visible = page.sections.filter((section) => section.visible);
  const opening = visible.find((section) => section.type === 'opening');
  if (!opening) {
    issues.push('Keep the opening note visible — it’s the first thing they read.');
  }
  for (const section of visible) {
    if (section.type === 'opening') {
      if (!section.config.title.trim()) issues.push('Opening note: add a headline.');
      if (!section.config.message.trim()) issues.push('Opening note: write a short message.');
    }
    if (section.type === 'letter' && !section.config.body.trim()) {
      issues.push('Birthday letter: write your letter, or hide the section.');
    }
    if (section.type === 'closing' && !section.config.title.trim()) {
      issues.push('Closing moment: add a closing headline, or hide the section.');
    }
    if (section.type === 'gift' && !section.config.revealMessage.trim()) {
      issues.push('Envelope surprise: add the message tucked inside, or hide the section.');
    }
  }
  return Array.from(new Set(issues));
}

export function sectionHasContent(section: BirthdaySection): boolean {
  switch (section.type) {
    case 'opening':
      return Boolean(section.config.title.trim() || section.config.message.trim());
    case 'gift':
      return Boolean(section.config.revealMessage.trim());
    case 'cake':
      return true;
    case 'gallery':
      return true;
    case 'voice':
      return true;
    case 'letter':
      return Boolean(section.config.body.trim());
    case 'closing':
      return Boolean(section.config.title.trim() || section.config.message.trim());
  }
}
