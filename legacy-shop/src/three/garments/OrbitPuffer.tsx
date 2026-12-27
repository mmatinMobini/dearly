import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import {
  baffle,
  catmullRom,
  clamp01,
  createFrontPatchGeometry,
  createParametricGeometry,
  createTubeGeometry,
  frontZAt,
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
import { DarkMaterial, HardwareMaterial, SoftMaterial } from '../SoftMaterial';
import { getWordmarkTexture } from '../textures';
import { DarkDisc, EndCap } from '../parts';
import type { Colorway } from '../../lib/types';

const Y_BOTTOM = -0.5;
const Y_TOP = 0.455;
const N = 2.5;
const BANDS = 5;
const COLLAR_H = 0.125;
const YOKE_PUFF = 0.03;
const YOKE_PUFF_Y = 0.018;

const NECK: NeckSpec = {
  neckA: 0.13,
  neckB: 0.106,
  yNeck: 0.6,
  neckFrontDrop: 0.032,
  neckBackRise: 0.012,
  neckZ: 0.012,
  nNeck: 2.2,
};
const FRONT_NECK_Y = necklineY(Math.PI / 2, NECK);

function torsoShape(v: number) {
  const a = lerp(0.452, 0.478, smoothstep(0, 0.5, v)) - 0.048 * smoothstep(0.78, 1, v);
  const b = lerp(0.205, 0.232, smoothstep(0, 0.55, v)) - 0.108 * smoothstep(0.74, 1, v);
  return { a, b };
}

/** Horizontal down channels with pinched stitch valleys. */
function quilt(v: number): number {
  const q = baffle(v * BANDS + 0.04);
  return 1 + 0.06 * q - 0.026 * (1 - q);
}

function torsoFrontZ(x: number, y: number): number {
  const v = clamp01((y - Y_BOTTOM) / (Y_TOP - Y_BOTTOM));
  const { a, b } = torsoShape(v);
  const k = quilt(v);
  return frontZAt(x, a * k, b * k, N);
}

function collarScale(t: number): number {
  return lerp(1, 1.105, smoothstep(0, 1, t)) * (1 + 0.035 * Math.sin(Math.PI * clamp01(t)));
}

/** Front Z of the whole centre line, from hem through yoke and up the funnel collar. */
function centreFrontZ(_x: number, y: number): number {
  if (y <= Y_TOP) return torsoFrontZ(_x, y);
  const outerZ = torsoFrontZ(0, Y_TOP);
  const innerZ = (NECK.neckZ ?? 0) + NECK.neckB;
  if (y <= FRONT_NECK_Y) {
    const v = clamp01((y - Y_TOP) / (FRONT_NECK_Y - Y_TOP));
    const t = smoothstep(0, 1, v);
    return lerp(outerZ, innerZ, t) * (1 + YOKE_PUFF * Math.sin(Math.PI * v));
  }
  const t = clamp01((y - FRONT_NECK_Y) / COLLAR_H);
  return (NECK.neckZ ?? 0) + NECK.neckB * collarScale(Math.min(t, 0.92));
}

function sleevePoints(side: 1 | -1): Vec3[] {
  return [
    [side * 0.36, 0.415, 0.012],
    [side * 0.445, 0.38, 0.015],
    [side * 0.522, 0.272, 0.026],
    [side * 0.565, 0.1, 0.05],
    [side * 0.574, -0.09, 0.09],
    [side * 0.558, -0.275, 0.125],
  ];
}

function sleeveRadius(t: number, angle: number): number {
  const base = lerp(0.118, 0.126, smoothstep(0, 0.18, t)) - 0.046 * smoothstep(0.22, 0.985, t);
  const q = baffle(t * 4.2 + 0.25);
  const quilted = 1 + 0.07 * q - 0.03 * (1 - q);
  return base * quilted * sleeveFlatten(angle, 0.03);
}

function pocketPoint(side: 1 | -1, t: number): Vec3 {
  const x = side * lerp(0.165, 0.345, t);
  const y = lerp(-0.045, -0.205, t) - Math.sin(Math.PI * t) * 0.008;
  return [x, y, torsoFrontZ(x, y)];
}

export function OrbitPuffer({ colorway }: { colorway: Colorway }) {
  const body = colorway.hex;
  const print = colorway.print ?? '#101114';
  const placketShade = tint(body, 0.93);
  const weltShade = tint(body, 0.82);

  const geometries = useMemo(() => {
    const top = torsoShape(1);
    const torso = createTorsoGeometry({
      yBottom: Y_BOTTOM,
      yTop: Y_TOP,
      n: N,
      shape: (v) => {
        const { a, b } = torsoShape(v);
        const k = quilt(v);
        return { a: a * k, b: b * k };
      },
      segU: 112,
      segV: 96,
    });

    const yoke = createYokeGeometry({
      yOuter: Y_TOP,
      aOuter: top.a * quilt(1),
      bOuter: top.b * quilt(1),
      nOuter: N,
      puff: YOKE_PUFF,
      puffY: YOKE_PUFF_Y,
      segU: 96,
      segV: 22,
      ...NECK,
    });

    // Funnel collar: outer wall, rolled top edge, inner wall dropping back inside.
    const collar = createParametricGeometry(104, 44, (u, v) => {
      const theta = u * Math.PI * 2;
      const yBase = necklineY(theta, NECK);
      let k: number;
      let y: number;
      if (v <= 0.66) {
        const t = v / 0.66;
        k = collarScale(t);
        y = yBase + COLLAR_H * t;
      } else if (v <= 0.82) {
        const t = (v - 0.66) / 0.16;
        const roll = Math.sin(t * Math.PI);
        k = lerp(1.105, 0.985, t) * (1 - 0.02 * roll);
        y = yBase + COLLAR_H + 0.008 * roll;
      } else {
        const t = (v - 0.82) / 0.18;
        k = lerp(0.985, 0.93, t);
        y = yBase + lerp(COLLAR_H, 0.055, t);
      }
      const [x, z] = superellipse(theta, NECK.neckA * k, NECK.neckB * k, NECK.nNeck ?? 2.2, 0, NECK.neckZ ?? 0);
      return [x, y, z];
    });

    const hemBand = createBandGeometry({
      yBottom: -0.537,
      yTop: -0.492,
      a: (v) => lerp(0.446, 0.459, v),
      b: (v) => lerp(0.2, 0.209, v),
      n: N,
      ribs: 46,
      ribDepth: 0.012,
    });

    const sleeves = ([1, -1] as const).map((side) => {
      const curve = catmullRom(sleevePoints(side));
      const sleeve = createTubeGeometry(curve, { segments: 104, radial: 44, radius: sleeveRadius });
      const end = endOfCurve(curve, 0);
      const back = endOfCurve(curve, -0.022).position;
      const front = endOfCurve(curve, 0.088).position;
      const cuffCurve = catmullRom([back, front]);
      const cuff = createTubeGeometry(cuffCurve, {
        segments: 14,
        radial: 56,
        radius: (t, angle) => (0.0735 - 0.005 * t) * ribFactor(angle, 16, 0.055),
      });
      const cap = endOfCurve(curve, 0.088);
      return {
        sleeve,
        cuff,
        capPosition: cap.position,
        capDirection: cap.direction,
        cuffEnd: end.position,
      };
    });

    // Tonal storm flap under the zip, then the teeth on top.
    const placket = createFrontPatchGeometry({
      x0: -0.028,
      x1: 0.028,
      y0: Y_BOTTOM + 0.008,
      y1: FRONT_NECK_Y + COLLAR_H * 0.93,
      zAt: centreFrontZ,
      offset: 0.008,
      segX: 4,
      segY: 88,
    });
    const zip = createFrontPatchGeometry({
      x0: -0.0075,
      x1: 0.0075,
      y0: Y_BOTTOM + 0.01,
      y1: FRONT_NECK_Y + COLLAR_H * 0.9,
      zAt: centreFrontZ,
      offset: 0.018,
      segX: 2,
      segY: 110,
    });

    const neckWell = createNeckWellGeometry(NECK, { depth: 0.12 });

    const pocketWelts = ([1, -1] as const).map((side) => {
      const weltPoints: Vec3[] = [];
      const zipPoints: Vec3[] = [];
      for (let i = 0; i <= 8; i += 1) {
        const t = i / 8;
        const [x, y, z] = pocketPoint(side, t);
        weltPoints.push([x, y, z + 0.004]);
        zipPoints.push([x, y, z + 0.017]);
      }
      const welt = createTubeGeometry(catmullRom(weltPoints), {
        segments: 30,
        radial: 10,
        radius: () => 0.017,
      });
      const teeth = createTubeGeometry(catmullRom(zipPoints), {
        segments: 30,
        radial: 8,
        radius: () => 0.0085,
      });
      const pullAt = pocketPoint(side, 0.08);
      return { welt, teeth, pullAt, side };
    });

    const patch = createFrontPatchGeometry({
      x0: 0.122,
      x1: 0.312,
      y0: 0.288,
      y1: 0.36,
      zAt: (x, y) => torsoFrontZ(x, y) + 0.002,
      offset: 0.014,
      segX: 12,
      segY: 6,
    });

    return { torso, yoke, collar, neckWell, hemBand, sleeves, placket, zip, pocketWelts, patch };
  }, []);

  const patchTexture = useMemo(() => getWordmarkTexture(print), [print]);
  const sliderZ = centreFrontZ(0, 0.402) + 0.03;
  const topStopZ = centreFrontZ(0, FRONT_NECK_Y + COLLAR_H * 0.88) + 0.024;

  return (
    <group>
      {/* Body */}
      <mesh geometry={geometries.torso} castShadow receiveShadow>
        <SoftMaterial color={body} finish="shell" />
      </mesh>
      <mesh geometry={geometries.yoke} castShadow receiveShadow>
        <SoftMaterial color={body} finish="shell" />
      </mesh>

      {/* Funnel collar */}
      <mesh geometry={geometries.collar} castShadow receiveShadow>
        <SoftMaterial color={body} finish="shell" />
      </mesh>
      <mesh geometry={geometries.neckWell}>
        <DarkMaterial />
      </mesh>

      {/* Hem band and dark interior */}
      <mesh geometry={geometries.hemBand} castShadow receiveShadow>
        <SoftMaterial color={tint(body, 0.92)} finish="shell" />
      </mesh>
      <DarkDisc position={[0, Y_BOTTOM + 0.008, 0]} scale={[0.44, 0.196]} />

      {/* Sleeves and ribbed storm cuffs */}
      {geometries.sleeves.map((parts, index) => (
        <group key={index}>
          <mesh geometry={parts.sleeve} castShadow receiveShadow>
            <SoftMaterial color={body} finish="shell" />
          </mesh>
          <mesh geometry={parts.cuff} castShadow receiveShadow>
            <SoftMaterial color={tint(body, 0.9)} finish="rib" />
          </mesh>
          <EndCap position={parts.capPosition} direction={parts.capDirection} radius={0.064} />
        </group>
      ))}

      {/* Front zip: storm flap, teeth, slider and pull */}
      <mesh geometry={geometries.placket} castShadow receiveShadow>
        <SoftMaterial color={placketShade} finish="shell" />
      </mesh>
      <mesh geometry={geometries.zip}>
        <SoftMaterial color="#1c1d21" finish="zip" />
      </mesh>
      <group position={[0, 0.402, sliderZ]} rotation={[0.08, 0, 0]}>
        <RoundedBox args={[0.036, 0.05, 0.024]} radius={0.009} smoothness={4} castShadow>
          <HardwareMaterial color="#c6c0b2" />
        </RoundedBox>
        <RoundedBox
          args={[0.036, 0.108, 0.012]}
          radius={0.006}
          smoothness={4}
          position={[0, -0.07, 0.012]}
          rotation={[0.14, 0, 0]}
          castShadow
        >
          <HardwareMaterial color="#c6c0b2" />
        </RoundedBox>
      </group>
      <RoundedBox
        args={[0.03, 0.02, 0.018]}
        radius={0.006}
        smoothness={3}
        position={[0, FRONT_NECK_Y + COLLAR_H * 0.88, topStopZ]}
      >
        <HardwareMaterial color="#c6c0b2" />
      </RoundedBox>

      {/* Slanted zip pockets */}
      {geometries.pocketWelts.map((pocket, index) => (
        <group key={index}>
          <mesh geometry={pocket.welt} castShadow receiveShadow>
            <SoftMaterial color={weltShade} finish="shell" />
          </mesh>
          <mesh geometry={pocket.teeth}>
            <SoftMaterial color="#1c1d21" finish="zip" />
          </mesh>
          <RoundedBox
            args={[0.024, 0.058, 0.014]}
            radius={0.005}
            smoothness={3}
            position={[pocket.pullAt[0], pocket.pullAt[1] - 0.01, pocket.pullAt[2] + 0.024]}
            rotation={[0.15, 0, pocket.side * 0.55]}
            castShadow
          >
            <HardwareMaterial color="#c6c0b2" />
          </RoundedBox>
        </group>
      ))}

      {/* Chest wordmark */}
      <mesh geometry={geometries.patch} renderOrder={2}>
        <meshStandardMaterial
          map={patchTexture}
          transparent
          roughness={0.74}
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
