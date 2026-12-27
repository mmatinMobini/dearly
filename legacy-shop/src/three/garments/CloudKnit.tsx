import { useMemo } from 'react';
import {
  catmullRom,
  clamp01,
  createParametricGeometry,
  createTubeGeometry,
  lerp,
  ribFactor,
  smoothstep,
  superellipse,
  tint,
  type Vec3,
} from '../geometry';
import {
  createBandGeometry,
  createNeckWellGeometry,
  createTorsoGeometry,
  createYokeGeometry,
  endOfCurve,
  necklineY,
  sleeveFlatten,
  type NeckSpec,
} from '../tailor';
import { DarkMaterial, SoftMaterial } from '../SoftMaterial';
import { DarkDisc, EndCap } from '../parts';
import type { Colorway } from '../../lib/types';

const Y_BOTTOM = -0.58;
const Y_TOP = 0.455;
const N = 2.38;
const BODY_RIBS = 40;
const COLLAR_H = 0.1;

const NECK: NeckSpec = {
  neckA: 0.126,
  neckB: 0.102,
  yNeck: 0.568,
  neckFrontDrop: 0.034,
  neckBackRise: 0.008,
  neckZ: 0.012,
  nNeck: 2.12,
};

function torsoShape(v: number) {
  const a = lerp(0.442, 0.478, smoothstep(0, 0.46, v)) - 0.05 * smoothstep(0.8, 1, v);
  const b = lerp(0.188, 0.218, smoothstep(0, 0.5, v)) - 0.098 * smoothstep(0.76, 1, v);
  return { a, b };
}

/** Vertical knit wales plus a little gravity slouch above the ribbed hem. */
function knitSurface(theta: number, v: number): number {
  const ribs = ribFactor(theta, BODY_RIBS, 0.011);
  const slouch =
    0.012 * Math.sin(theta * 3 + 0.8 + v * 5.5) * (1 - 0.55 * smoothstep(0.55, 1, v)) +
    0.006 * Math.sin(theta * 5 - 0.4 + v * 8) * smoothstep(0.15, 0.9, v);
  return ribs * (1 + slouch);
}

function collarScale(t: number): number {
  return lerp(1.2, 1.12, smoothstep(0, 1, t)) * (1 + 0.025 * Math.sin(Math.PI * clamp01(t)));
}

function sleevePoints(side: 1 | -1): Vec3[] {
  return [
    [side * 0.26, 0.37, 0.012],
    [side * 0.39, 0.36, 0.014],
    [side * 0.505, 0.29, 0.024],
    [side * 0.562, 0.115, 0.054],
    [side * 0.575, -0.1, 0.096],
    [side * 0.562, -0.29, 0.134],
  ];
}

function sleeveRadius(t: number, angle: number): number {
  const base = lerp(0.06, 0.132, smoothstep(0, 0.25, t)) - 0.04 * smoothstep(0.3, 0.97, t);
  const ribs = ribFactor(angle, 22, 0.03, 0);
  const folds = 1 + 0.012 * Math.sin(angle * 3 + t * 8.5 + 0.4) * smoothstep(0.32, 1, t);
  return base * ribs * folds * sleeveFlatten(angle, 0.04);
}

export function CloudKnit({ colorway }: { colorway: Colorway }) {
  const body = colorway.hex;
  const print = colorway.print ?? '#101114';
  const hemShade = tint(body, 0.94);

  const geometries = useMemo(() => {
    const top = torsoShape(1);
    const torso = createTorsoGeometry({
      yBottom: Y_BOTTOM,
      yTop: Y_TOP,
      n: N,
      shape: torsoShape,
      scale: knitSurface,
      segU: 200,
      segV: 64,
    });

    const yoke = createYokeGeometry({
      yOuter: Y_TOP,
      aOuter: top.a,
      bOuter: top.b,
      nOuter: N,
      puff: 0.014,
      puffY: 0.01,
      radialScale: (theta) => knitSurface(theta, 1),
      segU: 180,
      segV: 20,
      ...NECK,
    });
    const neckWell = createNeckWellGeometry(NECK, { depth: 0.1 });

    // Folded mock-neck collar: outer wall, rolled edge, inner wall.
    const collar = createParametricGeometry(160, 40, (u, v) => {
      const theta = u * Math.PI * 2;
      const yBase = necklineY(theta, NECK);
      const rib = ribFactor(theta, 60, 0.02);
      let k: number;
      let y: number;
      if (v <= 0.68) {
        const t = v / 0.68;
        k = collarScale(t) * rib;
        y = yBase + COLLAR_H * Math.sin((t * Math.PI) / 2);
      } else if (v <= 0.84) {
        const t = (v - 0.68) / 0.16;
        const roll = Math.sin(t * Math.PI);
        k = lerp(collarScale(1), 0.995, t) * rib * (1 + 0.02 * roll);
        y = yBase + COLLAR_H + 0.01 * roll;
      } else {
        const t = (v - 0.84) / 0.16;
        k = lerp(0.995, 0.94, t) * rib;
        y = yBase + lerp(COLLAR_H, 0.032, t);
      }
      const [x, z] = superellipse(theta, NECK.neckA * k, NECK.neckB * k, NECK.nNeck ?? 2.12, 0, NECK.neckZ ?? 0);
      return [x, y, z];
    });

    const hemBand = createBandGeometry({
      yBottom: -0.672,
      yTop: Y_BOTTOM + 0.01,
      a: (v) => lerp(0.424, 0.446, smoothstep(0, 1, v)),
      b: (v) => lerp(0.178, 0.19, smoothstep(0, 1, v)),
      n: N,
      ribs: 56,
      ribDepth: 0.034,
      bulge: 0.008,
    });

    // Fine rolled edge where the knit body meets the ribbed hem.
    const hemPoints: Vec3[] = [];
    for (let i = 0; i < 48; i += 1) {
      const theta = (i / 48) * Math.PI * 2;
      const [x, z] = superellipse(theta, 0.447, 0.191, N);
      hemPoints.push([x, Y_BOTTOM + 0.008, z]);
    }
    const hemSeam = createTubeGeometry(catmullRom(hemPoints, true), {
      segments: 110,
      radial: 6,
      radius: () => 0.006,
    });

    const sleeves = ([1, -1] as const).map((side) => {
      const curve = catmullRom(sleevePoints(side));
      const sleeve = createTubeGeometry(curve, { segments: 112, radial: 64, radius: sleeveRadius });
      const cuffCurve = catmullRom([endOfCurve(curve, -0.024).position, endOfCurve(curve, 0.075).position]);
      const cuff = createTubeGeometry(cuffCurve, {
        segments: 14,
        radial: 64,
        radius: (t, angle) => (0.072 - 0.005 * t) * ribFactor(angle, 20, 0.055),
      });
      const cap = endOfCurve(curve, 0.075);
      return {
        sleeve,
        cuff,
        capPosition: cap.position,
        capDirection: cap.direction,
        sleeveEnd: endOfCurve(curve, 0).position,
      };
    });

    return { torso, yoke, collar, neckWell, hemBand, hemSeam, sleeves };
  }, []);

  return (
    <group>
      <mesh geometry={geometries.torso} castShadow receiveShadow>
        <SoftMaterial color={body} finish="knit" />
      </mesh>
      <mesh geometry={geometries.yoke} castShadow receiveShadow>
        <SoftMaterial color={body} finish="knit" />
      </mesh>

      {/* Folded mock neck */}
      <mesh geometry={geometries.collar} castShadow receiveShadow>
        <SoftMaterial color={body} finish="rib" />
      </mesh>
      <mesh geometry={geometries.neckWell}>
        <DarkMaterial />
      </mesh>

      {/* Ribbed hem */}
      <mesh geometry={geometries.hemBand} castShadow receiveShadow>
        <SoftMaterial color={hemShade} finish="rib" />
      </mesh>
      <mesh geometry={geometries.hemSeam}>
        <SoftMaterial color={hemShade} finish="knit" />
      </mesh>
      <DarkDisc position={[0, -0.664, 0]} scale={[0.42, 0.176]} />

      {/* Woven hem label */}
      <mesh position={[0.262, -0.615, 0.142]} rotation={[0.02, 0.55, 0.02]} castShadow>
        <boxGeometry args={[0.052, 0.022, 0.008]} />
        <SoftMaterial color={print} finish="rib" />
      </mesh>

      {/* Relaxed sleeves with ribbed cuffs */}
      {geometries.sleeves.map((parts, index) => (
        <group key={index}>
          <mesh geometry={parts.sleeve} castShadow receiveShadow>
            <SoftMaterial color={body} finish="knit" />
          </mesh>
          <mesh geometry={parts.cuff} castShadow receiveShadow>
            <SoftMaterial color={hemShade} finish="rib" />
          </mesh>
          <EndCap position={parts.capPosition} direction={parts.capDirection} radius={0.06} />
        </group>
      ))}
    </group>
  );
}
