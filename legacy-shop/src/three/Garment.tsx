import type { Colorway, GarmentId } from '../lib/types';
import { OrbitPuffer } from './garments/OrbitPuffer';
import { HaloHoodie } from './garments/HaloHoodie';
import { DrapeTee } from './garments/DrapeTee';
import { PleatTrouser } from './garments/PleatTrouser';
import { CloudKnit } from './garments/CloudKnit';
import { LoopCap } from './garments/LoopCap';

export interface GarmentView {
  /** Model scale applied before framing. */
  readonly scale: number;
  /** Vertical position of the model group. */
  readonly y: number;
  /** Camera distance (fov 30) that frames the piece on a ~1:1 studio stage. */
  readonly distance: number;
  /** Orbit target height for the framed piece. */
  readonly targetY: number;
}

/** Per-garment framing so every piece fills its stage without touching the edges. */
export const GARMENT_VIEW: Record<GarmentId, GarmentView> = {
  'orbit-puffer': { scale: 0.95, y: -0.094, distance: 3.55, targetY: 0.0 },
  'halo-hoodie': { scale: 0.94, y: -0.045, distance: 3.85, targetY: 0.0 },
  'drape-tee': { scale: 0.96, y: 0.016, distance: 3.5, targetY: 0.0 },
  'pleat-trouser': { scale: 0.95, y: -0.03, distance: 4.25, targetY: 0.0 },
  'cloud-knit': { scale: 0.97, y: 0.0, distance: 3.65, targetY: 0.0 },
  'loop-cap': { scale: 1.0, y: 0.0, distance: 4.7, targetY: 0.0 },
};

function GarmentShape({ id, colorway }: { id: GarmentId; colorway: Colorway }) {
  switch (id) {
    case 'orbit-puffer':
      return <OrbitPuffer colorway={colorway} />;
    case 'halo-hoodie':
      return <HaloHoodie colorway={colorway} />;
    case 'drape-tee':
      return <DrapeTee colorway={colorway} />;
    case 'pleat-trouser':
      return <PleatTrouser colorway={colorway} />;
    case 'cloud-knit':
      return <CloudKnit colorway={colorway} />;
    case 'loop-cap':
      return <LoopCap colorway={colorway} />;
    default: {
      const exhaustive: never = id;
      return exhaustive;
    }
  }
}

export function Garment({
  id,
  colorway,
  scale = 1,
  offset = [0, 0, 0],
}: {
  id: GarmentId;
  colorway: Colorway;
  scale?: number;
  offset?: readonly [number, number, number];
}) {
  const view = GARMENT_VIEW[id];
  return (
    <group scale={view.scale * scale} position={[offset[0], view.y + offset[1], offset[2]]}>
      <GarmentShape id={id} colorway={colorway} />
    </group>
  );
}
