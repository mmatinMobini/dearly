import type { Colorway } from '../lib/types';
import { ViewerStage } from './ViewerStage';

export function HeroStage({
  colorway,
  spin,
  active = true,
  onFirstInteraction,
}: {
  colorway: Colorway;
  spin: boolean;
  active?: boolean;
  onFirstInteraction?: () => void;
}) {
  return (
    <ViewerStage
      className="hero-canvas"
      productId="orbit-puffer"
      colorway={colorway}
      interactive
      spin={spin}
      active={active}
      autoRotateSpeed={0.85}
      cameraFov={30}
      cameraDistance={4.15}
      cameraHeight={0.26}
      baseAspect={0.88}
      maxZoomOut={1.28}
      targetY={-0.02}
      minPolarAngle={Math.PI / 2 - 0.32}
      maxPolarAngle={Math.PI / 2 + 0.18}
      dpr={[1, 1.85]}
      envResolution={256}
      contactShadow
      shadowColor="#3a2e20"
      shadowOpacity={0.34}
      ariaLabel={`Interactive 3D model of the Orbit Puffer in ${colorway.name}. Drag horizontally to rotate.`}
      fallbackLabel={`Orbit Puffer in ${colorway.name}`}
      onFirstInteraction={onFirstInteraction}
    />
  );
}
