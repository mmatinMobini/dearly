import { describe, expect, it } from 'vitest';
import {
  sectionHasContent,
  validateDraftForSave,
  validateForPublish,
} from '@/features/birthday-editor/model/draft-validation';
import { findSectionOf, makePageView } from '../fixtures';

describe('validateDraftForSave', () => {
  it('accepts a complete page, even without a date', () => {
    expect(validateDraftForSave(makePageView())).toEqual([]);
    expect(validateDraftForSave(makePageView({ birthdayDate: null }))).toEqual([]);
  });

  it('flags missing title, recipient, and malformed dates', () => {
    expect(validateDraftForSave(makePageView({ title: ' ' }))).toHaveLength(1);
    expect(validateDraftForSave(makePageView({ title: 'A' }))[0]).toContain('title');
    expect(validateDraftForSave(makePageView({ recipientName: '' }))[0]).toContain('who this birthday is for');
    expect(validateDraftForSave(makePageView({ birthdayDate: '2026-02-30' }))[0]).toContain('date');
    expect(
      validateDraftForSave(makePageView({ title: '', recipientName: '', birthdayDate: 'bad' })),
    ).toHaveLength(3);
  });
});

describe('validateForPublish', () => {
  it('passes for a complete page with default sections', () => {
    expect(validateForPublish(makePageView())).toEqual([]);
  });

  it('requires a birthday date', () => {
    const issues = validateForPublish(makePageView({ birthdayDate: null }));
    expect(issues.some((issue) => issue.includes('birthday date'))).toBe(true);
  });

  it('requires a visible opening section', () => {
    const page = makePageView();
    page.sections = page.sections.map((section) =>
      section.type === 'opening' ? ({ ...section, visible: false } as typeof section) : section,
    );
    const issues = validateForPublish(page);
    expect(issues).toContain('Keep the opening note visible — it’s the first thing they read.');
  });

  it('validates required copy in visible sections', () => {
    const page = makePageView();
    const opening = findSectionOf(page, 'opening');
    const letter = findSectionOf(page, 'letter');
    const closing = findSectionOf(page, 'closing');
    const gift = findSectionOf(page, 'gift');
    page.sections = page.sections.map((section) => {
      if (section.type === 'opening') return { ...opening, config: { ...opening.config, title: '  ', message: '' } };
      if (section.type === 'letter') return { ...letter, config: { ...letter.config, body: ' ' } };
      if (section.type === 'closing') return { ...closing, config: { ...closing.config, title: '' } };
      if (section.type === 'gift') return { ...gift, config: { ...gift.config, revealMessage: '' } };
      return section;
    });
    const issues = validateForPublish(page);
    expect(issues).toContain('Opening note: add a headline.');
    expect(issues).toContain('Opening note: write a short message.');
    expect(issues).toContain('Birthday letter: write your letter, or hide the section.');
    expect(issues).toContain('Closing moment: add a closing headline, or hide the section.');
    expect(issues).toContain('Envelope surprise: add the message tucked inside, or hide the section.');
  });

  it('ignores optional copy in hidden sections', () => {
    const page = makePageView();
    const letter = findSectionOf(page, 'letter');
    page.sections = page.sections.map((section) =>
      section.type === 'letter'
        ? ({ ...letter, visible: false, config: { ...letter.config, body: '' } } as typeof section)
        : section,
    );
    expect(validateForPublish(page)).toEqual([]);
  });

  it('de-duplicates repeated issues', () => {
    const issues = validateForPublish(makePageView({ title: ' ', recipientName: '', birthdayDate: null }));
    expect(new Set(issues).size).toBe(issues.length);
  });
});

describe('sectionHasContent', () => {
  it('detects meaningful content per section type', () => {
    const page = makePageView();
    for (const section of page.sections) {
      expect(sectionHasContent(section)).toBe(true);
    }
    const opening = findSectionOf(page, 'opening');
    expect(sectionHasContent({ ...opening, config: { ...opening.config, title: '', message: '' } })).toBe(false);
    const letter = findSectionOf(page, 'letter');
    expect(sectionHasContent({ ...letter, config: { ...letter.config, body: '' } })).toBe(false);
    const closing = findSectionOf(page, 'closing');
    expect(sectionHasContent({ ...closing, config: { ...closing.config, title: '', message: '' } })).toBe(false);
  });
});
