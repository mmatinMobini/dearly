import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import {
  catmullRom,
  clamp01,
  createParametricGeometry,
  createTubeGeometry,
  frontZAt,
  gauss,
  lerp,
  smoothstep,
  superellipse,
  tint,
  type Vec3,
} from '../geometry';
import { createBandGeometry } from '../tailor';
import { HardwareMaterial, SoftMaterial } from '../SoftMaterial';
import { DarkDisc } from '../parts';
import type { Colorway } from '../../lib/types';

const WAIST_BOTTOM = 0.64;
const WAIST_TOP = 0.762;
const WAIST_N = 2.52;
const LEG_N = 2.48;
const LEG_TOP = 0.7;
const LEG_BOTTOM = -0.98;
const LEG_LENGTH = LEG_TOP - LEG_BOTTOM;
const CUFF_TOP = -0.905;

/**
 * Both legs are full tubes that rise to the waistband and overlap across the
 * centre line above the rise. Their overlap line doubles as the centre front
 * and centre back seam, so there is no hip block to intersect.
 * Keys: [v (0 waist, 1 hem), centre x offset, half width, half depth].
 */
const LEG_KEYS: ReadonlyArray<readonly [number, number, number, number]> = [
  [0.0, 0.02, 0.368, 0.204],
  [0.065, 0.03, 0.4, 0.228],
  [0.13, 0.038, 0.418, 0.246],
  [0.195, 0.058, 0.4, 0.252],
  [0.3, 0.13, 0.33, 0.246],
  [0.4, 0.188, 0.262, 0.24],
  [0.5, 0.214, 0.236, 0.242],
  [0.6, 0.228, 0.228, 0.246],
  [0.7, 0.236, 0.226, 0.249],
  [0.85, 0.244, 0.226, 0.252],
  [1.0, 0.25, 0.228, 0.254],
];

function legFrame(v: number, side: 1 | -1) {
  const t = clamp01(v);
  let index = 0;
  while (index < LEG_KEYS.length - 2 && t > LEG_KEYS[index + 1][0]) index += 1;
  const a0 = LEG_KEYS[index];
  const a1 = LEG_KEYS[index + 1];
  const local = smoothstep(0, 1, (t - a0[0]) / (a1[0] - a0[0]));
  return {
    cx: side * lerp(a0[1], a1[1], local),
    cz: side * (0.004 + 0.004 * Math.sin(Math.PI * t)),
    a: lerp(a0[2], a1[2], local),
    b: lerp(a0[3], a1[3], local),
  };
}

/** Two front pleats plus a pressed crease, starting under the waistband and softening at the break. */
function legScale(theta: number, v: number): number {
  const front = Math.PI / 2;
  const fadeIn = smoothstep(0.045, 0.16, v);
  const fade = (1 - 0.26 * smoothstep(0.62, 1, v)) * fadeIn;
  const inner = gauss(theta - front + 0.34, 0.085) * 0.058;
  const outer = gauss(theta - front - 0.22, 0.078) * 0.046;
  const crease = gauss(theta - front, 0.032) * 0.02;
  const drape =
    0.009 * Math.sin(theta * 5 + 0.9 + v * 4.5) * smoothstep(0.46, 1, v) +
    0.005 * Math.sin(theta * 8 - 0.4 + v * 6) * smoothstep(0.58, 1, v);
  return 1 + (inner + outer + crease) * fade + drape;
}

function legPoint(theta: number, v: number, side: 1 | -1, grow = 0): Vec3 {
  const { cx, cz, a, b } = legFrame(v, side);
  const k = legScale(theta, v);
  const [x, z] = superellipse(theta, a * k + grow, b * k + grow, LEG_N, cx, cz);
  return [x, lerp(LEG_TOP, LEG_BOTTOM, v), z];
}

/** Front Z of the leg that owns x at a given world y. */
function legFrontZ(x: number, y: number): number {
  const v = clamp01((LEG_TOP - y) / LEG_LENGTH);
  const side: 1 | -1 = x >= 0 ? 1 : -1;
  const { cx, cz, a, b } = legFrame(v, side);
  return cz + frontZAt(x - cx, a, b, LEG_N);
}

function pleatLine(side: 1 | -1, offset: number, grow: number): Vec3[] {
  const points: Vec3[] = [];
  for (let i = 0; i <= 14; i += 1) {
    const v = lerp(0.25, 0.97, i / 14);
    points.push(legPoint(Math.PI / 2 + offset, v, side, grow));
  }
  return points;
}

function waistShape(v: number) {
  return {
    a: lerp(0.416, 0.41, smoothstep(0, 1, v)),
    b: lerp(0.234, 0.228, smoothstep(0, 1, v)),
  };
}

export function PleatTrouser({ colorway }: { colorway: Colorway }) {
  const body = colorway.hex;
  const seam = tint(body, 0.77);
  const pressed = tint(body, 0.91);

  const geometries = useMemo(() => {
    const waistband = createBandGeometry({
      yBottom: WAIST_BOTTOM,
      yTop: WAIST_TOP,
      a: (v) => waistShape(v).a,
      b: (v) => waistShape(v).b,
      n: WAIST_N,
      bulge: 0.008,
      segU: 120,
      segV: 12,
    });

    const legs = ([1, -1] as const).map((side) => {
      const geometry = createParametricGeometry(132, 120, (u, v) => {
        const theta = u * Math.PI * 2;
        const { cx, cz, a, b } = legFrame(v, side);
        const k = legScale(theta, v);
        const [x, z] = superellipse(theta, a * k, b * k, LEG_N, cx, cz);
        const hemWave = 0.014 * Math.sin(theta * 2 + side * 0.8) * smoothstep(0.76, 1, v);
        return [x, lerp(LEG_TOP, LEG_BOTTOM, v) + hemWave, z];
      });

      const end = legFrame(1, side);
      const cuff = createParametricGeometry(112, 14, (u, v) => {
        const theta = u * Math.PI * 2;
        const k = 1.032 + 0.006 * Math.sin(Math.PI * v);
        const [x, z] = superellipse(theta, end.a * k, end.b * k, LEG_N, end.cx, end.cz);
        return [x, lerp(LEG_BOTTOM - 0.006, CUFF_TOP, v), z];
      });

      const cuffTopPoints: Vec3[] = [];
      for (let i = 0; i < 36; i += 1) {
        const theta = (i / 36) * Math.PI * 2;
        const k = 1.034;
        const [x, z] = superellipse(theta, end.a * k, end.b * k, LEG_N, end.cx, end.cz);
        cuffTopPoints.push([x, CUFF_TOP - 0.002, z]);
      }
      const cuffSeam = createTubeGeometry(catmullRom(cuffTopPoints, true), {
        segments: 84,
        radial: 6,
        radius: () => 0.0042,
      });

      return { geometry, cuff, cuffSeam, end, side };
    });

    // Belt loops spaced around the waistband.
    const beltLoops = [0.5, -0.5, 2.15, -2.15, 2.95].map((offset) => {
      const theta = Math.PI / 2 + offset;
      const { a, b } = waistShape(0.55);
      const grow = 1.018;
      const [x, z] = superellipse(theta, a * grow, b * grow, WAIST_N);
      const nx = Math.cos(theta) / a;
      const nz = Math.sin(theta) / b;
      const length = Math.hypot(nx, nz) || 1;
      const ux = nx / length;
      const uz = nz / length;
      return {
        position: [x + ux * 0.012, 0.7, z + uz * 0.012] as Vec3,
        rotationY: Math.atan2(ux, uz),
      };
    });

    // J-stitched fly across the right front panel.
    const flyPoints: Vec3[] = [];
    for (let i = 0; i <= 12; i += 1) {
      const t = i / 12;
      const x = lerp(0.024, 0.03, smoothstep(0, 0.6, t)) + 0.085 * Math.pow(smoothstep(0.62, 1, t), 1.6);
      const y = lerp(0.66, 0.32, t);
      flyPoints.push([x, y, legFrontZ(x, y) + 0.01]);
    }
    const flySeam = createTubeGeometry(catmullRom(flyPoints), {
      segments: 44,
      radial: 8,
      radius: (t) => 0.006 * (1 - 0.3 * smoothstep(0.7, 1, t)),
    });

    // Slanted side pocket openings.
    const pocketWelts = ([1, -1] as const).map((side) => {
      const points: Vec3[] = [];
      for (let i = 0; i <= 8; i += 1) {
        const t = i / 8;
        const x = side * lerp(0.185, 0.355, t);
        const y = lerp(WAIST_BOTTOM + 0.006, 0.445, t) - Math.sin(Math.PI * t) * 0.008;
        points.push([x, y, legFrontZ(x, y) + 0.012]);
      }
      return createTubeGeometry(catmullRom(points), {
        segments: 28,
        radial: 8,
        radius: (t) => 0.008 * (1 - 0.35 * t),
      });
    });

    // Pressed centre crease on each leg, with a subtle inner pleat shadow.
    const pleatDetails = ([1, -1] as const).flatMap((side) => {
      const crease = createTubeGeometry(catmullRom(pleatLine(side, 0, 0.006)), {
        segments: 64,
        radial: 6,
        radius: (t) => 0.0042 * (1 - 0.45 * t),
      });
      const innerPleat = createTubeGeometry(catmullRom(pleatLine(side, 0.405, 0.004)), {
        segments: 52,
        radial: 6,
        radius: (t) => 0.004 * (1 - 0.4 * t),
      });
      return [crease, innerPleat];
    });

    return { waistband, legs, beltLoops, flySeam, pocketWelts, pleatDetails };
  }, []);

  const waistFrontZ = waistShape(0.45).b * 1.008;

  return (
    <group position={[0, 0.04, 0]}>
      {/* Waistband */}
      <mesh geometry={geometries.waistband} castShadow receiveShadow>
        <SoftMaterial color={body} finish="twill" />
      </mesh>
      <DarkDisc
        position={[0, WAIST_TOP - 0.004, 0]}
        scale={[waistShape(1).a * 0.975, waistShape(1).b * 0.975]}
        rotation={[-Math.PI / 2, 0, 0]}
      />

      {/* Belt loops */}
      {geometries.beltLoops.map((loop, index) => (
        <RoundedBox
          key={index}
          args={[0.044, 0.136, 0.026]}
          radius={0.009}
          smoothness={3}
          position={loop.position}
          rotation={[0, loop.rotationY, 0]}
          castShadow
        >
          <SoftMaterial color={body} finish="twill" />
        </RoundedBox>
      ))}

      {/* Button */}
      <mesh position={[0, 0.696, waistFrontZ + 0.018]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.031, 0.033, 0.018, 28]} />
        <HardwareMaterial color="#c9c2b3" />
      </mesh>
      <mesh position={[0, 0.696, waistFrontZ + 0.029]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.019, 0.019, 0.004, 20]} />
        <HardwareMaterial color={seam} />
      </mesh>

      {/* Fly, pockets and pleats */}
      <mesh geometry={geometries.flySeam}>
        <SoftMaterial color={seam} finish="twill" />
      </mesh>
      {geometries.pocketWelts.map((geometry, index) => (
        <mesh key={index} geometry={geometry}>
          <SoftMaterial color={seam} finish="twill" />
        </mesh>
      ))}
      {geometries.pleatDetails.map((geometry, index) => (
        <mesh key={index} geometry={geometry}>
          <SoftMaterial color={index % 2 === 0 ? pressed : seam} finish="twill" />
        </mesh>
      ))}

      {/* Wide pleated legs with turned hems */}
      {geometries.legs.map(({ geometry, cuff, cuffSeam, end, side }) => (
        <group key={side}>
          <mesh geometry={geometry} castShadow receiveShadow>
            <SoftMaterial color={body} finish="twill" />
          </mesh>
          <mesh geometry={cuff} castShadow receiveShadow>
            <SoftMaterial color={body} finish="twill" />
          </mesh>
          <mesh geometry={cuffSeam}>
            <SoftMaterial color={seam} finish="twill" />
          </mesh>
          <DarkDisc
            position={[end.cx, LEG_BOTTOM - 0.008, end.cz]}
            scale={[end.a * 0.985, end.b * 0.985]}
          />
        </group>
      ))}
    </group>
  );
}
