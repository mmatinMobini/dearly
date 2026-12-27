import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import {
  addMediaToPage,
  removeMediaFromPage,
  reorderImagesInPage,
  updateMediaInPage,
} from '@/features/birthdays/utils/page-media';
import { getImageAssets } from '@/features/birthdays/utils/page-helpers';
import { Button } from '@/shared/ui/button';
import { GalleryEditor } from '../shared/gallery-editor';
import { StepActions } from './wizard-shell';
import type { WizardStepProps } from './types';

export function StepPhotos({ ownerId, page, patchCached, onContinue, onBack, canGoBack }: WizardStepProps) {
  const images = useMemo(() => getImageAssets(page), [page]);

  return (
    <div className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-7">
      <GalleryEditor
        ownerId={ownerId}
        pageId={page.id}
        images={images}
        simple
        onAdded={(asset) => patchCached((current) => addMediaToPage(current, asset))}
        onRemoved={(mediaId) => patchCached((current) => removeMediaFromPage(current, mediaId))}
        onUpdated={(asset) => patchCached((current) => updateMediaInPage(current, asset.id, { caption: asset.caption }))}
        onReordered={(ordered) => patchCached((current) => reorderImagesInPage(current, ordered))}
      />

      <StepActions
        onBack={canGoBack ? onBack : undefined}
        hint="Photos are saved as they upload. You can add captions and reorder them in the studio."
      >
        <Button type="button" size="lg" onClick={onContinue}>
          {images.length === 0 ? 'Skip for now' : 'Save & continue'}
          <ArrowRight aria-hidden="true" />
        </Button>
      </StepActions>
    </div>
  );
}
