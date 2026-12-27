import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import {
  catmullRom,
  createParametricGeometry,
  createTubeGeometry,
  lerp,
  smoothstep,
  tint,
  type Vec3,
} from '../geometry';
import { HardwareMaterial, SoftMaterial } from '../SoftMaterial';
import { getCapPrintTexture } from '../textures';
import type { Colorway } from '../../lib/types';

const RX = 0.68;
const RZ = 0.79;
const H = 0.55;
const BRIM_SPAN = 0.94;
const SEAM_COUNT = 6;

function crownRaw(theta: number, t: number, grow = 1): Vec3 {
  const tt = Math.min(1, Math.max(0, t));
  const rho = Math.pow(Math.max(0, 1 - Math.pow(tt, 2.05)), 0.62);
  const panel = 1 + 0.03 * Math.abs(Math.sin(3 * (theta - Math.PI / 2))) * Math.sin(Math.PI * tt);
  const lift = 1 + 0.08 * Math.sin(theta) * (1 - 0.32 * tt);
  const x = RX * rho * grow * panel * Math.cos(theta);
  const z = RZ * rho * grow * panel * Math.sin(theta) - 0.035 * smoothstep(0.15, 1, tt);
  const y = H * Math.pow(tt, 0.88) * lift * (1 + (grow - 1) * 0.35);
  return [x, y, z];
}

/** Point on the crown plus an outward offset along the local surface normal. */
function crownOffsetPoint(theta: number, t: number, offset: number): Vec3 {
  const e = 0.006;
  const p = crownRaw(theta, t);
  const pt = crownRaw(theta + e, t);
  const pb = crownRaw(theta - e, t);
  const up = crownRaw(theta, Math.min(1, t + e));
  const down = crownRaw(theta, Math.max(0, t - e));
  const du = new THREE.Vector3(pt[0] - pb[0], pt[1] - pb[1], pt[2] - pb[2]);
  const dt = new THREE.Vector3(up[0] - down[0], up[1] - down[1], up[2] - down[2]);
  const n = du.cross(dt).normalize();
  const radial = new THREE.Vector3(p[0], p[1] - 0.2, p[2] + 0.02);
  if (n.dot(radial) < 0) n.multiplyScalar(-1);
  return [p[0] + n.x * offset, p[1] + n.y * offset, p[2] + n.z * offset];
}

function brimReach(u: number, v: number): { reach: number; env: number } {
  const u2 = u * 2 - 1;
  const env = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u2), 2.6)), 0.62);
  return { reach: 0.44 * Math.pow(v, 0.92) * env, env };
}

function brimPoint(u: number, v: number): Vec3 {
  const u2 = u * 2 - 1;
  const phi = u2 * BRIM_SPAN;
  const { reach, env } = brimReach(u, v);
  const x = (RX * 1.002 + reach * 0.92) * Math.sin(phi);
  const z = (RZ * 1.002 + reach * 1.05) * Math.cos(phi);
  const y =
    0.02 +
    0.02 * Math.sin(Math.PI * v) * env -
    0.17 * Math.pow(v, 1.55) * env -
    0.3 * Math.pow(v, 1.1) * Math.pow(Math.abs(u2), 2.3) * env;
  return [x, y, z];
}

export function LoopCap({ colorway }: { colorway: Colorway }) {
  const body = colorway.hex;
  const print = colorway.print ?? '#101114';
  const seam = tint(body, 0.7);
  const under = tint(body, 0.82);

  const geometries = useMemo(() => {
    const crown = createParametricGeometry(120, 44, (u, v) => {
      const theta = u * Math.PI * 2;
      // Denser sampling near the curved top for a smooth silhouette.
      const t = Math.pow(v, 0.86);
      return crownRaw(theta, t, 1);
    });

    // Six raised panel seams from the base band to the top button.
    const seams: THREE.BufferGeometry[] = [];
    for (let index = 0; index < SEAM_COUNT; index += 1) {
      const theta = Math.PI / 2 + Math.PI / 6 + (index * Math.PI * 2) / SEAM_COUNT;
      const points: Vec3[] = [];
      for (let step = 0; step <= 18; step += 1) {
        const t = lerp(0.015, 0.985, step / 18);
        points.push(crownOffsetPoint(theta, t, 0.006));
      }
      seams.push(
        createTubeGeometry(catmullRom(points), {
          segments: 40,
          radial: 8,
          radius: (p) => 0.0095 * (1 - 0.35 * p),
        }),
      );
    }

    // Base seam and sweatband lip around the crown.
    const basePoints: Vec3[] = [];
    for (let i = 0; i < 72; i += 1) {
      const theta = (i / 72) * Math.PI * 2;
      basePoints.push(crownRaw(theta, 0.022, 1.012));
    }
    const baseSeam = createTubeGeometry(catmullRom(basePoints, true), {
      segments: 120,
      radial: 8,
      radius: () => 0.008,
    });

    const brim = createParametricGeometry(64, 18, (u, v) => brimPoint(u, v), { closedU: false });

    // Bound outer edge hides the gap between top and underside.
    const brimEdgePoints: Vec3[] = [];
    for (let i = 0; i <= 40; i += 1) {
      const [x, y, z] = brimPoint(i / 40, 1);
      brimEdgePoints.push([x, y - 0.009, z]);
    }
    const brimEdge = createTubeGeometry(catmullRom(brimEdgePoints), {
      segments: 100,
      radial: 10,
      radius: (t) => 0.0125 * (0.82 + 0.18 * Math.sin(Math.PI * t)),
    });

    // Front embroidery panel following the crown curvature.
    const frontPatch = createParametricGeometry(
      30,
      16,
      (u, v) => {
        const theta = Math.PI / 2 + (1 - 2 * u) * 0.4;
        const t = lerp(0.22, 0.62, v);
        return crownOffsetPoint(theta, t, 0.014);
      },
      { closedU: false },
    );

    // Dark arch insert where the snapback opens at the back.
    const backArch = createParametricGeometry(24, 12, (u, v) => {
      const theta = -Math.PI / 2 + (u * 2 - 1) * 0.3;
      const t = lerp(0.04, 0.26, v);
      return crownOffsetPoint(theta, t, 0.004);
    });

    return { crown, seams, baseSeam, brim, brimEdge, frontPatch, backArch };
  }, []);

  const printTexture = useMemo(() => getCapPrintTexture(print), [print]);

  return (
    <group position={[0, -0.2, -0.2]}>
      {/* Crown */}
      <mesh geometry={geometries.crown} castShadow receiveShadow>
        <SoftMaterial color={body} finish="cap" />
      </mesh>

      {/* Panel seams and base binding */}
      {geometries.seams.map((geometry, index) => (
        <mesh key={index} geometry={geometry}>
          <SoftMaterial color={seam} finish="cap" />
        </mesh>
      ))}
      <mesh geometry={geometries.baseSeam} castShadow>
        <SoftMaterial color={seam} finish="cap" />
      </mesh>

      {/* Covered top button */}
      <mesh position={[0, H + 0.012, -0.035]} scale={[1, 0.52, 1]} castShadow>
        <sphereGeometry args={[0.058, 24, 16]} />
        <SoftMaterial color={body} finish="cap" />
      </mesh>

      {/* Curved visor, underside facing and bound edge */}
      <mesh geometry={geometries.brim} castShadow receiveShadow>
        <SoftMaterial color={body} finish="cap" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometries.brim} position={[0, -0.018, 0]}>
        <SoftMaterial color={under} finish="cap" />
      </mesh>
      <mesh geometry={geometries.brimEdge} castShadow>
        <SoftMaterial color={body} finish="cap" />
      </mesh>

      {/* Front embroidery */}
      <mesh geometry={geometries.frontPatch} renderOrder={2}>
        <meshStandardMaterial
          map={printTexture}
          transparent
          roughness={0.86}
          metalness={0}
          polygonOffset
          polygonOffsetFactor={-2}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Back opening and adjustable strap */}
      <mesh geometry={geometries.backArch}>
        <SoftMaterial color={seam} finish="cap" />
      </mesh>
      <group position={[0, 0.066, -RZ * 1.0 - 0.018]}>
        <RoundedBox args={[0.34, 0.078, 0.032]} radius={0.015} smoothness={4} castShadow>
          <SoftMaterial color={body} finish="cap" />
        </RoundedBox>
        <RoundedBox args={[0.094, 0.094, 0.036]} radius={0.016} smoothness={4} position={[0.092, 0, -0.014]} castShadow>
          <HardwareMaterial color="#c9c2b3" />
        </RoundedBox>
        <mesh position={[0.092, 0, -0.036]}>
          <boxGeometry args={[0.044, 0.034, 0.012]} />
          <HardwareMaterial color={tint(body, 0.25)} />
        </mesh>
      </group>
    </group>
  );
}
