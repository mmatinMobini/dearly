import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ResolvedMediaAsset } from '@/features/birthdays/model/types';

export interface GalleryLightboxProps {
  photos: ResolvedMediaAsset[];
  index: number;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

/**
 * Accessible photo viewer rendered inside the experience root. Traps focus,
 * closes on Escape, moves with the arrow keys, and disables non-existent steps.
 */
export function GalleryLightbox({ photos, index, onClose, onNavigate }: GalleryLightboxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const photo = photos[index];
  const hasPrev = index > 0;
  const hasNext = index < photos.length - 1;

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowLeft' && hasPrev) {
        event.preventDefault();
        onNavigate(index - 1);
        return;
      }
      if (event.key === 'ArrowRight' && hasNext) {
        event.preventDefault();
        onNavigate(index + 1);
        return;
      }
      if (event.key === 'Tab') {
        const root = containerRef.current;
        if (!root) return;
        const focusable = Array.from(root.querySelectorAll<HTMLElement>('button:not([disabled])'));
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || !root.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !root.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasNext, hasPrev, index, onClose, onNavigate]);

  if (!photo) return null;

  return (
    <div
      ref={containerRef}
      className="exp-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo viewer: photo ${index + 1} of ${photos.length}`}
    >
      <div className="exp-lightbox__bar">
        <span className="exp-lightbox__count" aria-live="polite">
          Photo {index + 1} of {photos.length}
        </span>
        <button
          ref={closeRef}
          type="button"
          className="exp-lightbox__close"
          onClick={onClose}
          aria-label="Close photo viewer"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="exp-lightbox__stage" onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}>
        <button
          type="button"
          className="exp-lightbox__nav"
          onClick={() => onNavigate(index - 1)}
          disabled={!hasPrev}
          aria-label="Previous photo"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>

        <figure className="exp-lightbox__figure">
          {photo.url ? (
            <img
              key={photo.id}
              src={photo.url}
              alt={photo.caption || `Photo ${index + 1}`}
              className="exp-lightbox__img"
              decoding="async"
            />
          ) : (
            <div className="exp-lightbox__missing">This photo couldn’t be loaded right now.</div>
          )}
          {photo.caption ? (
            <figcaption className="exp-lightbox__caption">
              <span className="exp-lightbox__caption-script">{photo.caption}</span>
            </figcaption>
          ) : null}
        </figure>

        <button
          type="button"
          className="exp-lightbox__nav"
          onClick={() => onNavigate(index + 1)}
          disabled={!hasNext}
          aria-label="Next photo"
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
