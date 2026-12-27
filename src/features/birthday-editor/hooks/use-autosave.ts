import { useCallback, useEffect, useRef } from 'react';
import { useEditorStore } from '@/features/birthday-editor/store/editor-store';
import { validateDraftForSave } from '@/features/birthday-editor/model/draft-validation';
import { getServices } from '@/infrastructure';
import { getErrorMessage } from '@/shared/lib/errors';

export const AUTOSAVE_DELAY_MS = 900;

/**
 * Debounced, serialized autosave for the studio working copy.
 *
 * - Any edit bumps `revision`; when `revision > savedRevision` the timer restarts.
 * - Saves run one at a time. Edits made while a save is in flight are saved by the next loop.
 * - Failures keep the working copy intact, surface `saveStatus = 'error'`, and wait for `retry()`.
 */
export function useAutosave(ownerId: string) {
  const revision = useEditorStore((state) => state.revision);
  const savedRevision = useEditorStore((state) => state.savedRevision);
  const saveStatus = useEditorStore((state) => state.saveStatus);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const flush = useCallback(async (): Promise<boolean> => {
    if (inFlightRef.current) await inFlightRef.current;

    for (let guard = 0; guard < 20; guard += 1) {
      const state = useEditorStore.getState();
      if (!state.page) return true;
      if (state.revision <= state.savedRevision) return true;

      // Do not attempt to persist a half-typed invalid draft (e.g. deleted title);
      // leave it dirty and let validation block publishing until fixed.
      const blocking = validateDraftForSave(state.page);
      if (blocking.length > 0) {
        useEditorStore.setState({
          saveStatus: 'error',
          saveError: blocking[0] ?? 'Please fix the highlighted fields before saving.',
        });
        return false;
      }

      const rev = state.revision;
      const snapshot = state.page;
      state.markSaving(rev);

      const run = (async () => {
        try {
          const saved = await getServices().birthdays.saveDraft(ownerId, snapshot);
          useEditorStore.getState().markSaved(rev, saved);
        } catch (error) {
          useEditorStore
            .getState()
            .markSaveError(rev, getErrorMessage(error, 'We couldn’t save your changes. Please try again.'));
        }
      })();
      inFlightRef.current = run;
      await run;
      inFlightRef.current = null;

      const after = useEditorStore.getState();
      if (after.saveStatus === 'error') return false;
      // Newer edits arrived during the save — loop persists them immediately.
      if (after.revision <= after.savedRevision) return true;
    }
    return true;
  }, [ownerId]);

  // Debounced trigger on each revision change.
  useEffect(() => {
    if (!(revision > savedRevision)) return;
    if (saveStatus === 'error' || saveStatus === 'saving') return;
    const timer = window.setTimeout(() => {
      void flush();
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [revision, savedRevision, saveStatus, flush]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      const state = useEditorStore.getState();
      if (state.page && state.revision > state.savedRevision) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Best-effort flush when the studio unmounts.
  useEffect(
    () => () => {
      void flush();
    },
    [flush],
  );

  const retry = useCallback(() => {
    const state = useEditorStore.getState();
    if (state.saveStatus === 'error') {
      const blocking = state.page ? validateDraftForSave(state.page) : [];
      if (blocking.length > 0) return;
      state.retrySave();
    }
  }, []);

  return { flush, retry };
}
