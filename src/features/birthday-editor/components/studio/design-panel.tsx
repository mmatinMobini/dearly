import { ThemeControls } from '@/features/themes/components/theme-controls';
import { ThemePicker } from '@/features/themes/components/theme-picker';
import { useEditorStore } from '@/features/birthday-editor/store/editor-store';

export function DesignPanel() {
  const page = useEditorStore((state) => state.page);
  const setTheme = useEditorStore((state) => state.setTheme);

  if (!page) return null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl text-foreground">Theme &amp; palette</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Choose a preset that feels like them, then adjust the colors and type. Contrast warnings help keep
          every word easy to read.
        </p>
        <ThemePicker value={page.theme} onChange={setTheme} className="mt-3.5" />
      </div>

      <div className="border-t border-border pt-5">
        <ThemeControls value={page.theme} onChange={setTheme} compact />
      </div>
    </div>
  );
}
