import { useMemo } from 'react';
import * as THREE from 'three';
import type { ThreeElements } from '@react-three/fiber';
import { getBumpTexture } from './textures';

export type Finish =
  | 'shell'
  | 'fleece'
  | 'jersey'
  | 'knit'
  | 'twill'
  | 'cap'
  | 'rib'
  | 'zip'
  | 'rubber';

interface FinishSpec {
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  sheen: number;
  sheenRoughness: number;
  sheenBoost: number;
  bump?: 'ripstop' | 'fleece' | 'jersey' | 'rib' | 'knit' | 'twill' | 'canvas' | 'zip';
  repeat?: readonly [number, number];
  bumpScale?: number;
}

const FINISHES: Record<Finish, FinishSpec> = {
  shell: {
    roughness: 0.46,
    metalness: 0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.52,
    sheen: 0.26,
    sheenRoughness: 0.62,
    sheenBoost: 0.16,
    bump: 'ripstop',
    repeat: [14, 10],
    bumpScale: 0.03,
  },
  fleece: {
    roughness: 0.97,
    metalness: 0,
    clearcoat: 0,
    clearcoatRoughness: 1,
    sheen: 0.55,
    sheenRoughness: 0.9,
    sheenBoost: 0.2,
    bump: 'fleece',
    repeat: [14, 10],
    bumpScale: 0.058,
  },
  jersey: {
    roughness: 0.95,
    metalness: 0,
    clearcoat: 0,
    clearcoatRoughness: 1,
    sheen: 0.32,
    sheenRoughness: 0.86,
    sheenBoost: 0.15,
    bump: 'jersey',
    repeat: [12, 8],
    bumpScale: 0.032,
  },
  knit: {
    roughness: 0.98,
    metalness: 0,
    clearcoat: 0,
    clearcoatRoughness: 1,
    sheen: 0.7,
    sheenRoughness: 0.92,
    sheenBoost: 0.28,
    bump: 'knit',
    repeat: [9, 7],
    bumpScale: 0.085,
  },
  twill: {
    roughness: 0.87,
    metalness: 0,
    clearcoat: 0.03,
    clearcoatRoughness: 0.8,
    sheen: 0.34,
    sheenRoughness: 0.76,
    sheenBoost: 0.18,
    bump: 'twill',
    repeat: [7, 10],
    bumpScale: 0.045,
  },
  cap: {
    roughness: 0.91,
    metalness: 0,
    clearcoat: 0,
    clearcoatRoughness: 1,
    sheen: 0.26,
    sheenRoughness: 0.84,
    sheenBoost: 0.14,
    bump: 'canvas',
    repeat: [8, 8],
    bumpScale: 0.04,
  },
  rib: {
    roughness: 0.96,
    metalness: 0,
    clearcoat: 0,
    clearcoatRoughness: 1,
    sheen: 0.5,
    sheenRoughness: 0.88,
    sheenBoost: 0.2,
    bump: 'rib',
    repeat: [8, 2],
    bumpScale: 0.06,
  },
  zip: {
    roughness: 0.58,
    metalness: 0.15,
    clearcoat: 0.08,
    clearcoatRoughness: 0.5,
    sheen: 0,
    sheenRoughness: 1,
    sheenBoost: 0,
    bump: 'zip',
    repeat: [1, 14],
    bumpScale: 0.05,
  },
  rubber: {
    roughness: 0.52,
    metalness: 0.1,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
    sheen: 0.1,
    sheenRoughness: 0.9,
    sheenBoost: 0.1,
  },
};

type MaterialProps = ThreeElements['meshPhysicalMaterial'];

export interface SoftMaterialProps extends Omit<MaterialProps, 'color' | 'roughness' | 'metalness'> {
  color: string;
  finish?: Finish;
  /** Slightly darken or lighten the sheen tint instead of lightening the base colour. */
  sheenTint?: string;
}

/** Shared tactile material: one colour in, a full PBR finish with fabric sheen out. */
export function SoftMaterial({ color, finish = 'jersey', sheenTint, ...rest }: SoftMaterialProps) {
  const spec = FINISHES[finish];
  const bumpMap = useMemo(() => {
    if (!spec.bump) return null;
    const [rx, ry] = spec.repeat ?? [1, 1];
    return getBumpTexture(spec.bump, rx, ry);
  }, [spec]);

  const sheenColor = useMemo(() => {
    const base = new THREE.Color(color);
    if (sheenTint) return new THREE.Color(sheenTint);
    return base.clone().lerp(new THREE.Color('#ffffff'), spec.sheenBoost);
  }, [color, sheenTint, spec.sheenBoost]);

  return (
    <meshPhysicalMaterial
      color={color}
      roughness={spec.roughness}
      metalness={spec.metalness}
      clearcoat={spec.clearcoat}
      clearcoatRoughness={spec.clearcoatRoughness}
      sheen={spec.sheen}
      sheenRoughness={spec.sheenRoughness}
      sheenColor={sheenColor}
      bumpMap={bumpMap ?? undefined}
      bumpScale={spec.bumpScale ?? 0}
      side={THREE.DoubleSide}
      envMapIntensity={0.8}
      {...rest}
    />
  );
}

/** Dark interior for neck openings, hems and sleeve ends. */
export function DarkMaterial(props: MaterialProps) {
  return (
    <meshStandardMaterial
      color="#07080b"
      roughness={0.95}
      metalness={0}
      side={THREE.DoubleSide}
      {...props}
    />
  );
}

/** Soft matte plastic for zips, pulls, buttons, and caps. */
export function HardwareMaterial({ color = '#14151a', ...rest }: { color?: string } & MaterialProps) {
  return (
    <meshStandardMaterial
      color={color}
      roughness={0.38}
      metalness={0.35}
      side={THREE.DoubleSide}
      envMapIntensity={1}
      {...rest}
    />
  );
}
