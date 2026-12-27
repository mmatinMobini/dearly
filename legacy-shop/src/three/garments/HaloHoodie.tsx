import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import {
  catmullRom,
  clamp01,
  createParametricGeometry,
  createTubeGeometry,
  frontZAt,
  lerp,
  ribFactor,
  smoothstep,
  tint,
  type Vec3,
} from '../geometry';
import {
  createBandGeometry,
  createNeckTube,
  createNeckWellGeometry,
  createTorsoGeometry,
  createYokeGeometry,
  endOfCurve,
  sleeveFlatten,
  type NeckSpec,
} from '../tailor';
import { DarkMaterial, HardwareMaterial, SoftMaterial } from '../SoftMaterial';
import { DarkDisc, EndCap } from '../parts';
import type { Colorway } from '../../lib/types';

const Y_BOTTOM = -0.6;
const Y_TOP = 0.46;
const N = 2.4;

const NECK: NeckSpec = {
  neckA: 0.125,
  neckB: 0.102,
  yNeck: 0.585,
  neckFrontDrop: 0.03,
  neckBackRise: 0.006,
  neckZ: 0.012,
  nNeck: 2.15,
};

const HOOD_Y0 = 0.4;
const HOOD_H = 0.37;

function torsoShape(v: number) {
  const a = lerp(0.455, 0.485, smoothstep(0, 0.45, v)) - 0.052 * smoothstep(0.8, 1, v);
  const b = lerp(0.2, 0.225, smoothstep(0, 0.5, v)) - 0.105 * smoothstep(0.76, 1, v);
  return { a, b };
}

function drape(theta: number, v: number): number {
  const lower = 1 - smoothstep(0, 0.55, v);
  const folds = 0.01 * Math.sin(theta * 7 + 0.7 + v * 2.6) * lower;
  const soft = 0.004 * Math.sin(theta * 3 - v * 5.5 + 1.2);
  return 1 + folds + soft;
}

function torsoFrontZ(x: number, y: number): number {
  const v = clamp01((y - Y_BOTTOM) / (Y_TOP - Y_BOTTOM));
  const { a, b } = torsoShape(v);
  const s = Math.asin(Math.min(0.999, Math.abs(x) / a)) * Math.sign(x);
  const k = drape(Math.PI / 2 - s, v);
  return frontZAt(x, a * k, b * k, N);
}

function sleevePoints(side: 1 | -1): Vec3[] {
  return [
    [side * 0.26, 0.386, 0.012],
    [side * 0.4, 0.376, 0.014],
    [side * 0.5, 0.3, 0.021],
    [side * 0.555, 0.14, 0.046],
    [side * 0.575, -0.07, 0.085],
    [side * 0.56, -0.26, 0.125],
  ];
}

function sleeveRadius(t: number, angle: number): number {
  const base =
    lerp(0.06, 0.128, smoothstep(0, 0.24, t)) -
    0.042 * smoothstep(0.28, 0.96, t) -
    0.006 * smoothstep(0.9, 1, t);
  const folds =
    1 + 0.014 * Math.sin(angle * 3 + t * 8.5) * (1 - 0.5 * t) + 0.006 * Math.sin(angle * 5 - t * 12);
  return base * folds * sleeveFlatten(angle, 0.03);
}

/** Teardrop pouch of the hood resting on the upper back. */
function hoodSection(v: number) {
  const halfW = 0.262 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs((v - 0.56) / 0.57), 2.4)));
  const halfT = 0.032 + 0.056 * Math.sin(Math.PI * clamp01(v * 0.9 + 0.05));
  const z0 = -0.058 - 0.055 * v;
  return { halfW, halfT, z0 };
}

function hoodBackZ(v: number): number {
  const { halfT, z0 } = hoodSection(v);
  return z0 - halfT;
}

/**
 * Open U-shaped rim of the hood: it meets the neckband at both front ends,
 * rises beside the neck and arches over the back. The top sits just above
 * the shoulder line so the hood reads as folded down, not as a halo.
 */
const HOOD_RIM: Vec3[] = [
  [0.07, 0.497, 0.132],
  [0.152, 0.536, 0.1],
  [0.206, 0.606, 0.012],
  [0.224, 0.678, -0.088],
  [0.168, 0.742, -0.16],
  [0.07, 0.774, -0.195],
  [0, 0.782, -0.203],
  [-0.07, 0.774, -0.195],
  [-0.168, 0.742, -0.16],
  [-0.224, 0.678, -0.088],
  [-0.206, 0.606, 0.012],
  [-0.152, 0.536, 0.1],
  [-0.07, 0.497, 0.132],
];

/** Pocket outline helper: s across (-1..1), v from top (0) to bottom (1). */
function pocketPoint(s: number, v: number): Vec3 {
  const halfW = 0.262 + 0.148 * smoothstep(0, 0.42, v) - 0.018 * smoothstep(0.86, 1, v);
  const x = s * halfW;
  const yBottom = -0.452 - 0.038 * (1 - s * s);
  const y = lerp(-0.148, yBottom, v);
  const bulge =
    0.03 *
    Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 4)), 0.5) *
    Math.pow(Math.sin(Math.PI * clamp01(v * 0.96 + 0.02)), 0.55);
  const sideSoft = 0.005 * Math.sin(Math.PI * v) * Math.sin(s * Math.PI);
  return [x, y, torsoFrontZ(x, y) + 0.012 + bulge + sideSoft];
}

export function HaloHoodie({ colorway }: { colorway: Colorway }) {
  const body = colorway.hex;
  const print = colorway.print ?? '#101114';
  const seam = tint(body, 0.76);
  const softSeam = tint(body, 0.88);
  const pocketShade = tint(body, 0.985);

  const geometries = useMemo(() => {
    const top = torsoShape(1);
    const torso = createTorsoGeometry({
      yBottom: Y_BOTTOM,
      yTop: Y_TOP,
      n: N,
      shape: torsoShape,
      scale: drape,
      segU: 120,
      segV: 84,
    });

    const yoke = createYokeGeometry({
      yOuter: Y_TOP,
      aOuter: top.a,
      bOuter: top.b,
      nOuter: N,
      puff: 0.016,
      puffY: 0.012,
      radialScale: (theta) => drape(theta, 1),
      segU: 96,
      segV: 20,
      ...NECK,
    });

    const neckband = createNeckTube(NECK, {
      radius: 0.026,
      offset: 0.002,
      segments: 96,
      radial: 14,
    });
    const neckWell = createNeckWellGeometry(NECK, { depth: 0.1 });

    const hemBand = createBandGeometry({
      yBottom: -0.704,
      yTop: -0.592,
      a: (v) => lerp(0.437, 0.456, smoothstep(0, 1, v)),
      b: (v) => lerp(0.19, 0.2, smoothstep(0, 1, v)),
      n: N,
      ribs: 58,
      ribDepth: 0.022,
      bulge: 0.012,
    });

    const sleeves = ([1, -1] as const).map((side) => {
      const curve = catmullRom(sleevePoints(side));
      const sleeve = createTubeGeometry(curve, { segments: 104, radial: 44, radius: sleeveRadius });
      const cuffCurve = catmullRom([endOfCurve(curve, -0.02).position, endOfCurve(curve, 0.088).position]);
      const cuff = createTubeGeometry(cuffCurve, {
        segments: 14,
        radial: 56,
        radius: (t, angle) => (0.072 - 0.006 * t) * ribFactor(angle, 16, 0.055),
      });
      const cap = endOfCurve(curve, 0.088);
      return { sleeve, cuff, capPosition: cap.position, capDirection: cap.direction };
    });

    const hoodBag = createParametricGeometry(
      72,
      44,
      (u, v) => {
        const theta = u * Math.PI * 2;
        const { halfW, halfT, z0 } = hoodSection(v);
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const x = halfW * Math.sign(c) * Math.pow(Math.abs(c), 0.86);
        const z = z0 + halfT * Math.sign(s) * Math.pow(Math.abs(s), 0.86);
        return [x, HOOD_Y0 + HOOD_H * v, z];
      },
      { closedU: true },
    );

    const hoodRim = createTubeGeometry(catmullRom(HOOD_RIM), {
      segments: 120,
      radial: 26,
      radius: (t, angle) => {
        const ends = Math.sin(Math.PI * clamp01(t));
        const base = 0.022 + 0.014 * Math.pow(ends, 0.35);
        const folds =
          1 +
          0.05 * Math.sin(angle * 2 + t * Math.PI * 10) +
          0.03 * Math.sin(angle * 3 - t * Math.PI * 16);
        return base * folds;
      },
    });

    const hoodSeamPoints: Vec3[] = [];
    for (let i = 0; i <= 14; i += 1) {
      const v = lerp(0.14, 0.97, i / 14);
      hoodSeamPoints.push([0, HOOD_Y0 + HOOD_H * v, hoodBackZ(v) - 0.002]);
    }
    const hoodSeam = createTubeGeometry(catmullRom(hoodSeamPoints), {
      segments: 36,
      radial: 8,
      radius: () => 0.006,
    });

    const drawstrings = ([1, -1] as const).map((side) => {
      const points: Vec3[] = [];
      for (let i = 0; i <= 10; i += 1) {
        const t = i / 10;
        const x = side * (0.056 + 0.007 * t + 0.006 * Math.sin(t * 6));
        const y = lerp(0.505, 0.272, t) - Math.sin(Math.PI * t) * 0.004;
        const chestZ = torsoFrontZ(x, Math.max(y, -0.1)) + 0.017;
        const z = lerp(0.138, chestZ, smoothstep(0, 0.22, t));
        points.push([x, y, z]);
      }
      const geometry = createTubeGeometry(catmullRom(points), {
        segments: 44,
        radial: 10,
        radius: () => 0.0085,
      });
      const tip = points[points.length - 1];
      return { geometry, tip, side };
    });

    const pocket = createParametricGeometry(
      56,
      38,
      (u, v) => pocketPoint(u * 2 - 1, v),
      { closedU: false },
    );

    const pocketTopPoints: Vec3[] = [];
    for (let i = 0; i <= 10; i += 1) {
      const s = lerp(-1, 1, i / 10);
      const [x, y, z] = pocketPoint(s, 0);
      pocketTopPoints.push([x, y + 0.002, z + 0.006]);
    }
    const pocketTop = createTubeGeometry(catmullRom(pocketTopPoints), {
      segments: 32,
      radial: 10,
      radius: () => 0.01,
    });

    const pocketOpenings = ([1, -1] as const).map((side) => {
      const points: Vec3[] = [];
      for (let i = 0; i <= 8; i += 1) {
        const v = lerp(0.0, 0.88, i / 8);
        const [x, y, z] = pocketPoint(side, v);
        points.push([x, y, z + 0.005]);
      }
      return createTubeGeometry(catmullRom(points), {
        segments: 28,
        radial: 8,
        radius: (t) => 0.0075 * (1 - 0.35 * t),
      });
    });

    const pocketBottomPoints: Vec3[] = [];
    for (let i = 0; i <= 12; i += 1) {
      const s = lerp(-0.94, 0.94, i / 12);
      const [x, y, z] = pocketPoint(s, 1);
      pocketBottomPoints.push([x, y, z + 0.004]);
    }
    const pocketBottom = createTubeGeometry(catmullRom(pocketBottomPoints), {
      segments: 40,
      radial: 8,
      radius: () => 0.005,
    });

    return {
      torso,
      yoke,
      neckband,
      neckWell,
      hemBand,
      sleeves,
      hoodBag,
      hoodRim,
      hoodSeam,
      drawstrings,
      pocket,
      pocketTop,
      pocketOpenings,
      pocketBottom,
    };
  }, []);

  const topCornerZ = torsoFrontZ(0.262, -0.148);

  return (
    <group>
      {/* Body and shoulders */}
      <mesh geometry={geometries.torso} castShadow receiveShadow>
        <SoftMaterial color={body} finish="fleece" />
      </mesh>
      <mesh geometry={geometries.yoke} castShadow receiveShadow>
        <SoftMaterial color={body} finish="fleece" />
      </mesh>

      {/* Neckband and halftone interior */}
      <mesh geometry={geometries.neckband} castShadow receiveShadow>
        <SoftMaterial color={body} finish="fleece" />
      </mesh>
      <mesh geometry={geometries.neckWell}>
        <DarkMaterial />
      </mesh>

      {/* Ribbed hem */}
      <mesh geometry={geometries.hemBand} castShadow receiveShadow>
        <SoftMaterial color={body} finish="rib" />
      </mesh>
      <DarkDisc position={[0, Y_BOTTOM + 0.008, 0]} scale={[0.435, 0.19]} />

      {/* Woven hem tab */}
      <mesh position={[0.312, -0.648, 0.164]} rotation={[0.06, 0.64, 0.02]} castShadow>
        <boxGeometry args={[0.058, 0.026, 0.01]} />
        <SoftMaterial color={print} finish="rib" />
      </mesh>

      {/* Hood: folded pouch on the upper back, open rolled rim, centre seam */}
      <mesh geometry={geometries.hoodBag} castShadow receiveShadow>
        <SoftMaterial color={body} finish="fleece" />
      </mesh>
      <mesh geometry={geometries.hoodRim} castShadow receiveShadow>
        <SoftMaterial color={body} finish="fleece" />
      </mesh>
      <mesh geometry={geometries.hoodSeam}>
        <SoftMaterial color={softSeam} finish="fleece" />
      </mesh>

      {/* Flat drawcords with metal aglets */}
      {geometries.drawstrings.map((string) => (
        <group key={string.side}>
          <mesh geometry={string.geometry} castShadow>
            <SoftMaterial color={tint(body, 0.96)} finish="rib" />
          </mesh>
          <mesh
            position={[string.tip[0], string.tip[1] - 0.022, string.tip[2] - 0.002]}
            rotation={[0.12, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.0095, 0.0105, 0.052, 16]} />
            <HardwareMaterial color="#c9c2b3" />
          </mesh>
        </group>
      ))}

      {/* Kangaroo pocket */}
      <mesh geometry={geometries.pocket} castShadow receiveShadow>
        <SoftMaterial color={pocketShade} finish="fleece" />
      </mesh>
      <mesh geometry={geometries.pocketTop} castShadow receiveShadow>
        <SoftMaterial color={body} finish="fleece" />
      </mesh>
      {geometries.pocketOpenings.map((geometry, index) => (
        <mesh key={index} geometry={geometry}>
          <SoftMaterial color={seam} finish="fleece" />
        </mesh>
      ))}
      <mesh geometry={geometries.pocketBottom}>
        <SoftMaterial color={softSeam} finish="fleece" />
      </mesh>
      {([1, -1] as const).map((side) => (
        <RoundedBox
          key={side}
          args={[0.028, 0.007, 0.012]}
          radius={0.0025}
          smoothness={3}
          position={[side * 0.264, -0.146, topCornerZ + 0.022]}
          rotation={[0, side * 0.55, 0]}
          castShadow
        >
          <SoftMaterial color={seam} finish="fleece" />
        </RoundedBox>
      ))}

      {/* Sleeves and ribbed cuffs */}
      {geometries.sleeves.map((parts, index) => (
        <group key={index}>
          <mesh geometry={parts.sleeve} castShadow receiveShadow>
            <SoftMaterial color={body} finish="fleece" />
          </mesh>
          <mesh geometry={parts.cuff} castShadow receiveShadow>
            <SoftMaterial color={body} finish="rib" />
          </mesh>
          <EndCap position={parts.capPosition} direction={parts.capDirection} radius={0.063} />
        </group>
      ))}
    </group>
  );
}
