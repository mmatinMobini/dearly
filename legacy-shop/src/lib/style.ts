import type { CSSProperties } from 'react';

/** Sets the custom properties that theme a studio stage. */
export function stageVars(bg: string, ink: string): CSSProperties {
  return { '--stage-bg': bg, '--stage-ink': ink } as CSSProperties;
}

/** Sets the custom property that colours a swatch dot. */
export function dotVars(hex: string): CSSProperties {
  return { '--dot': hex } as CSSProperties;
}
