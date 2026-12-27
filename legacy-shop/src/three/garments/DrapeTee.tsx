import { useMemo } from 'react';
import * as THREE from 'three';
import {
  catmullRom,
  clamp01,
  createFrontPatchGeometry,
  createTubeGeometry,
  frontZAt,
  gauss,
  lerp,
  smoothstep,
  tint,
  type Vec3,
} from '../geometry';
import {
  createBandGeometry,
  createCurveBand,
  createNeckTube,
  createNeckWellGeometry,
  createTorsoGeometry,
  createYokeGeometry,
  endOfCurve,
  sleeveFlatten,
  type NeckSpec,
} from '../tailor';
import { DarkMaterial, SoftMaterial } from '../SoftMaterial';
import { getTeePrintTexture } from '../textures';
import { DarkDisc, EndCap } from '../parts';
import type { Colorway } from '../../lib/types';

const Y_BOTTOM = -0.6;
const Y_TOP = 0.46;
const N = 2.45;

const NECK: NeckSpec = {
  neckA: 0.128,
  neckB: 0.102,
  yNeck: 0.572,
  neckFrontDrop: 0.052,
  neckBackRise: 0.008,
  neckZ: 0.012,
  nNeck: 2.15,
};

function torsoShape(v: number) {
  const a = lerp(0.462, 0.49, smoothstep(0, 0.42, v)) - 0.046 * smoothstep(0.82, 1, v);
  const b = lerp(0.192, 0.216, smoothstep(0, 0.46, v)) - 0.084 * smoothstep(0.78, 1, v);
  return { a, b };
}

/** Soft vertical column folds that release toward the hem. */
function drape(theta: number, v: number): number {
  const lower = 1 - smoothstep(0, 0.66, v);
  const columns =
    0.011 * Math.sin(theta * 7 + 0.5 + v * 2.4) * Math.pow(lower, 1.15) +
    0.008 * Math.sin(theta * 4 - 0.8 + v * 4.2) * smoothstep(0.1, 0.85, v);
  const sidePull = 0.004 * gauss(Math.abs(theta - Math.PI / 2) - Math.PI / 2, 0.3) * (1 - v);
  return 1 + columns + sidePull;
}

function teeFrontZ(x: number, y: number): number {
  const v = clamp01((y - Y_BOTTOM) / (Y_TOP - Y_BOTTOM));
  const { a, b } = torsoShape(v);
  const ratio = Math.min(0.999, Math.abs(x) / a);
  return frontZAt(x, a * drape(Math.PI / 2 - Math.asin(ratio), v), b * drape(Math.PI / 2 - Math.asin(ratio), v), N);
}

function sleevePoints(side: 1 | -1): Vec3[] {
  return [
    [side * 0.26, 0.392, 0.012],
    [side * 0.395, 0.378, 0.014],
    [side * 0.5, 0.32, 0.02],
    [side * 0.562, 0.222, 0.028],
    [side * 0.59, 0.115, 0.034],
  ];
}

function sleeveRadius(t: number, angle: number): number {
  const base =
    lerp(0.055, 0.124, smoothstep(0, 0.26, t)) -
    0.012 * smoothstep(0.34, 0.96, t) -
    0.003 * smoothstep(0.95, 1, t);
  const folds = 1 + 0.02 * Math.sin(angle * 3 + t * 7.5 + 0.6) * smoothstep(0.34, 1, t);
  return base * folds * sleeveFlatten(angle, 0.05);
}

export function DrapeTee({ colorway }: { colorway: Colorway }) {
  const body = colorway.hex;
  const print = colorway.print ?? '#101114';
  const hemTint = tint(body, 0.92);

  const geometries = useMemo(() => {
    const top = torsoShape(1);
    const torso = createTorsoGeometry({
      yBottom: Y_BOTTOM,
      yTop: Y_TOP,
      n: N,
      shape: torsoShape,
      scale: drape,
      yLift: (theta, v) => 0.012 * Math.sin(theta * 2 + 0.4) * (1 - smoothstep(0, 0.25, v)),
      segU: 132,
      segV: 88,
    });

    const yoke = createYokeGeometry({
      yOuter: Y_TOP,
      aOuter: top.a,
      bOuter: top.b,
      nOuter: N,
      puff: 0.014,
      puffY: 0.01,
      segU: 96,
      segV: 20,
      ...NECK,
    });

    const collar = createNeckTube(NECK, {
      radius: 0.027,
      offset: 0.002,
      segments: 104,
      radial: 16,
    });
    const neckWell = createNeckWellGeometry(NECK, { depth: 0.09 });

    const hemBand = createBandGeometry({
      yBottom: Y_BOTTOM - 0.018,
      yTop: Y_BOTTOM + 0.012,
      a: (v) => lerp(0.452, 0.461, v),
      b: (v) => lerp(0.186, 0.192, v),
      n: N,
      bulge: 0.004,
      segU: 120,
      segV: 8,
    });

    const sleeves = ([1, -1] as const).map((side) => {
      const curve = catmullRom(sleevePoints(side));
      const sleeve = createTubeGeometry(curve, { segments: 72, radial: 44, radius: sleeveRadius });
      const hem = createCurveBand(curve, 0.9, 1.0, (t, angle) => sleeveRadius(t, angle) + 0.007, 8, 44);
      const cap = endOfCurve(curve, 0.006);
      const end = curve.getPointAt(1);
      return {
        sleeve,
        hem,
        capPosition: cap.position,
        capDirection: cap.direction,
        capRadius: sleeveRadius(1, 0) * 0.93,
        end,
      };
    });

    const chestPrint = createFrontPatchGeometry({
      x0: -0.225,
      x1: 0.225,
      y0: -0.075,
      y1: 0.3,
      zAt: teeFrontZ,
      offset: 0.014,
      segX: 20,
      segY: 20,
    });

    // Shoulder seam tapes from the neck to the sleeve heads, riding the yoke.
    const shoulderSeams = ([1, -1] as const).map((side) => {
      const points: Vec3[] = [];
      for (let i = 0; i <= 10; i += 1) {
        const s = i / 10;
        const t = smoothstep(0, 1, s);
        const swell = 1 + 0.014 * Math.sin(Math.PI * t);
        const x = side * lerp(top.a, NECK.neckA, t) * swell;
        const y = lerp(Y_TOP, NECK.yNeck, t) + 0.01 * Math.sin(Math.PI * t) + 0.007;
        const z = lerp(0, NECK.neckZ ?? 0, t) * swell + 0.004;
        points.push([x, y, z]);
      }
      return createTubeGeometry(catmullRom(points), {
        segments: 30,
        radial: 8,
        radius: () => 0.0075,
      });
    });

    return { torso, yoke, collar, neckWell, hemBand, sleeves, chestPrint, shoulderSeams };
  }, []);

  const printTexture = useMemo(() => getTeePrintTexture(print), [print]);

  return (
    <group>
      <mesh geometry={geometries.torso} castShadow receiveShadow>
        <SoftMaterial color={body} finish="jersey" />
      </mesh>
      <mesh geometry={geometries.yoke} castShadow receiveShadow>
        <SoftMaterial color={body} finish="jersey" />
      </mesh>

      {/* Ribbed crew collar and dark inside */}
      <mesh geometry={geometries.collar} castShadow receiveShadow>
        <SoftMaterial color={body} finish="rib" />
      </mesh>
      <mesh geometry={geometries.neckWell}>
        <DarkMaterial />
      </mesh>

      {/* Narrow folded hem */}
      <mesh geometry={geometries.hemBand} castShadow receiveShadow>
        <SoftMaterial color={hemTint} finish="jersey" />
      </mesh>
      <DarkDisc position={[0, Y_BOTTOM - 0.012, 0]} scale={[0.445, 0.184]} />

      {/* Shoulder seam tapes */}
      {geometries.shoulderSeams.map((geometry, index) => (
        <mesh key={index} geometry={geometry}>
          <SoftMaterial color={hemTint} finish="jersey" />
        </mesh>
      ))}

      {/* Short wide sleeves */}
      {geometries.sleeves.map((parts, index) => (
        <group key={index}>
          <mesh geometry={parts.sleeve} castShadow receiveShadow>
            <SoftMaterial color={body} finish="jersey" />
          </mesh>
          <mesh geometry={parts.hem} castShadow receiveShadow>
            <SoftMaterial color={hemTint} finish="jersey" />
          </mesh>
          <EndCap position={parts.capPosition} direction={parts.capDirection} radius={parts.capRadius} />
        </group>
      ))}

      {/* Chest print */}
      <mesh geometry={geometries.chestPrint} renderOrder={2}>
        <meshStandardMaterial
          map={printTexture}
          transparent
          roughness={0.84}
          metalness={0}
          polygonOffset
          polygonOffsetFactor={-2}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
