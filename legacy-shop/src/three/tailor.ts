import * as THREE from 'three';
import {
  catmullRom,
  createParametricGeometry,
  createTubeGeometry,
  lerp,
  smoothstep,
  superellipse,
  type Vec3,
} from './geometry';

/**
 * Shared tailoring primitives. Everything is built around a ghost-mannequin
 * fit: a fitted torso loft, a sloping shoulder yoke with an open neckline,
 * and slim tapered sleeve tubes that meet the body at the armhole.
 */

export interface Ring {
  a: number;
  b: number;
}

export interface TorsoOptions {
  yBottom: number;
  yTop: number;
  /** Base half-width (a) and front-back depth (b) at v = 0..1 (hem to shoulder edge). */
  shape: (v: number) => Ring;
  n?: number;
  cz?: number | ((v: number) => number);
  /** Radial multiplier: 1 is the plain silhouette, above 1 adds quilt volume. */
  scale?: (theta: number, v: number) => number;
  /** Vertical offset added after the loft, for hem waves and drape. */
  yLift?: (theta: number, v: number) => number;
  segU?: number;
  segV?: number;
}

/** Closed torso loft from hem (v = 0) to the shoulder edge (v = 1). */
export function createTorsoGeometry({
  yBottom,
  yTop,
  shape,
  n = 2.45,
  cz = 0,
  scale,
  yLift,
  segU = 96,
  segV = 72,
}: TorsoOptions): THREE.BufferGeometry {
  return createParametricGeometry(segU, segV, (u, v) => {
    const theta = u * Math.PI * 2;
    const { a, b } = shape(v);
    const k = scale ? scale(theta, v) : 1;
    const offset = typeof cz === 'function' ? cz(v) : cz;
    const [x, z] = superellipse(theta, a * k, b * k, n, 0, offset);
    const y = lerp(yBottom, yTop, v) + (yLift ? yLift(theta, v) : 0);
    return [x, y, z];
  });
}

export interface NeckSpec {
  neckA: number;
  neckB: number;
  yNeck: number;
  /** How far the front of the neckline dips below yNeck. */
  neckFrontDrop?: number;
  /** How far the back of the neckline rises above yNeck. */
  neckBackRise?: number;
  neckZ?: number;
  nNeck?: number;
}

export interface YokeOptions extends NeckSpec {
  yOuter: number;
  aOuter: number;
  bOuter: number;
  outerZ?: number;
  nOuter?: number;
  /** Radial swelling across the slope, for a padded shoulder. */
  puff?: number;
  /** Vertical lift across the slope. */
  puffY?: number;
  radialScale?: (theta: number, v: number) => number;
  segU?: number;
  segV?: number;
}

/** Height of the neckline ring at a given angle (front is theta = PI / 2). */
export function necklineY(theta: number, spec: NeckSpec): number {
  const s = Math.sin(theta);
  const front = Math.max(0, s);
  const back = Math.max(0, -s);
  return (
    spec.yNeck -
    (spec.neckFrontDrop ?? 0) * Math.pow(front, 1.5) +
    (spec.neckBackRise ?? 0) * Math.pow(back, 1.5)
  );
}

/** Sloping shoulder panel from the top of the torso loft in to the neck hole. */
export function createYokeGeometry({
  yOuter,
  aOuter,
  bOuter,
  outerZ = 0,
  nOuter = 2.45,
  puff = 0,
  puffY = 0,
  radialScale,
  segU = 96,
  segV = 26,
  ...neck
}: YokeOptions): THREE.BufferGeometry {
  const nNeck = neck.nNeck ?? 2.15;
  const neckZ = neck.neckZ ?? 0;
  return createParametricGeometry(segU, segV, (u, v) => {
    const theta = u * Math.PI * 2;
    const [ox, oz] = superellipse(theta, aOuter, bOuter, nOuter, 0, outerZ);
    const [ix, iz] = superellipse(theta, neck.neckA, neck.neckB, nNeck, 0, neckZ);
    const t = smoothstep(0, 1, v);
    const swell = 1 + puff * Math.sin(Math.PI * v);
    const extra = radialScale ? radialScale(theta, v) : 1;
    const x = lerp(ox, ix, t) * swell * extra;
    const z = lerp(oz, iz, t) * swell * extra;
    const y = lerp(yOuter, necklineY(theta, neck), t) + puffY * Math.sin(Math.PI * v);
    return [x, y, z];
  });
}

/** Points around the neck hole, lifted for collars and trims. */
export function neckRingPoints(spec: NeckSpec, lift = 0, count = 28): Vec3[] {
  const n = spec.nNeck ?? 2.15;
  const z0 = spec.neckZ ?? 0;
  const points: Vec3[] = [];
  for (let i = 0; i < count; i += 1) {
    const theta = (i / count) * Math.PI * 2;
    const [x, z] = superellipse(theta, spec.neckA, spec.neckB, n, 0, z0);
    points.push([x, necklineY(theta, spec) + lift, z]);
  }
  return points;
}

/**
 * Dark funnel-shaped well under a neck opening, flush with the neckline. It
 * gives every garment a believable empty interior from any viewing angle.
 */
export function createNeckWellGeometry(
  spec: NeckSpec,
  { depth = 0.11, inset = 0.975, segU = 64, segV = 8 }: { depth?: number; inset?: number; segU?: number; segV?: number } = {},
): THREE.BufferGeometry {
  const n = spec.nNeck ?? 2.15;
  const z0 = spec.neckZ ?? 0;
  return createParametricGeometry(segU, segV, (u, v) => {
    const theta = u * Math.PI * 2;
    const top = necklineY(theta, spec);
    const shrink = inset * Math.pow(1 - smoothstep(0, 1, v), 0.7) + 0.04 * v;
    const [x, z] = superellipse(theta, spec.neckA * shrink, spec.neckB * shrink, n, 0, z0);
    return [x, top - depth * Math.pow(v, 0.85), z];
  });
}

/** Closed collar tube following a neckline (crew rib, rolled neck, etc.). */
export function createNeckTube(
  spec: NeckSpec,
  {
    lift = 0,
    radius = 0.02,
    segments = 96,
    radial = 16,
    offset = 0,
  }: { lift?: number; radius?: number | ((t: number, angle: number) => number); segments?: number; radial?: number; offset?: number } = {},
): THREE.BufferGeometry {
  const points = neckRingPoints(spec, lift);
  // Pull the ring slightly outward so the tube straddles the seam.
  const grown: Vec3[] = points.map(([x, y, z]) => {
    const len = Math.hypot(x, z) || 1;
    return [x + (x / len) * offset, y, z + (z / len) * offset];
  });
  return createTubeGeometry(catmullRom(grown, true), {
    segments,
    radial,
    closed: true,
    radius: typeof radius === 'number' ? () => radius : radius,
  });
}

export interface BandOptions {
  yBottom: number;
  yTop: number;
  a: number | ((v: number) => number);
  b: number | ((v: number) => number);
  n?: number;
  cz?: number | ((v: number) => number);
  /** Number of vertical ribs, if this band is ribbed. */
  ribs?: number;
  ribDepth?: number;
  /** Outward swell at the middle of the band. */
  bulge?: number;
  segU?: number;
  segV?: number;
}

/** Simple lofted band: ribbed hems, cuffs built as lofts, waistbands. */
export function createBandGeometry({
  yBottom,
  yTop,
  a,
  b,
  n = 2.45,
  cz = 0,
  ribs = 0,
  ribDepth = 0,
  bulge = 0,
  segU = 120,
  segV = 14,
}: BandOptions): THREE.BufferGeometry {
  return createParametricGeometry(segU, segV, (u, v) => {
    const theta = u * Math.PI * 2;
    const av = typeof a === 'function' ? a(v) : a;
    const bv = typeof b === 'function' ? b(v) : b;
    const offset = typeof cz === 'function' ? cz(v) : cz;
    let k = 1 + bulge * Math.sin(Math.PI * v);
    if (ribs > 0) {
      k *= 1 + ribDepth * Math.pow(0.5 + 0.5 * Math.cos(theta * ribs), 1.2);
    }
    const [x, z] = superellipse(theta, av * k, bv * k, n, 0, offset);
    return [x, lerp(yBottom, yTop, v), z];
  });
}

/**
 * Open band that follows a sub-range of a curve, used for sleeve hems and
 * stitched cuffs. Radius gets the same (t, angle) callback as a full tube.
 */
export function createCurveBand(
  curve: THREE.CatmullRomCurve3,
  t0: number,
  t1: number,
  radius: (t: number, angle: number) => number,
  segments = 16,
  radial = 36,
): THREE.BufferGeometry {
  const frameCount = 160;
  const frames = curve.computeFrenetFrames(frameCount, false);
  const cols = radial + 1;
  const rows = segments + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];
  const point = new THREE.Vector3();

  for (let i = 0; i <= segments; i += 1) {
    const t = lerp(t0, t1, i / segments);
    curve.getPointAt(t, point);
    const frameIndex = Math.round(t * frameCount);
    const normal = frames.normals[frameIndex];
    const binormal = frames.binormals[frameIndex];
    for (let j = 0; j <= radial; j += 1) {
      const angle = (j / radial) * Math.PI * 2;
      const r = radius(t, angle);
      const cos = Math.cos(angle) * r;
      const sin = Math.sin(angle) * r;
      const index = i * cols + j;
      positions[index * 3] = point.x + normal.x * cos + binormal.x * sin;
      positions[index * 3 + 1] = point.y + normal.y * cos + binormal.y * sin;
      positions[index * 3 + 2] = point.z + normal.z * cos + binormal.z * sin;
      uvs[index * 2] = i / segments;
      uvs[index * 2 + 1] = j / radial;
    }
  }

  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** End point and tangent of a curve, pushed out by `extend` units along the tangent. */
export function endOfCurve(
  curve: THREE.CatmullRomCurve3,
  extend = 0,
): { position: Vec3; direction: Vec3 } {
  const point = curve.getPointAt(1);
  const tangent = curve.getTangentAt(1).normalize();
  return {
    position: [point.x + tangent.x * extend, point.y + tangent.y * extend, point.z + tangent.z * extend],
    direction: [tangent.x, tangent.y, tangent.z],
  };
}

/** Slight oval flattening front-to-back, so sleeves read as cut-and-sewn cloth. */
export function sleeveFlatten(angle: number, amount = 0.035): number {
  return 1 + amount * Math.cos(angle * 2);
}
