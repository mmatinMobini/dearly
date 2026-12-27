import * as THREE from 'three';

export type Vec3 = readonly [number, number, number];

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Bell-shaped bump, handy for pleats, folds and stitching volumes. */
export function gauss(value: number, sigma: number): number {
  return Math.exp(-(value * value) / (2 * sigma * sigma));
}

/**
 * Point on a superellipse. n = 2 is an ellipse; larger values square it off,
 * which gives inflated garments their boxy, pillowy silhouette.
 */
export function superellipse(
  theta: number,
  rx: number,
  rz: number,
  n = 2.4,
  cx = 0,
  cz = 0,
): [number, number] {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const exponent = 2 / n;
  const x = Math.sign(c) * Math.pow(Math.abs(c), exponent) * rx;
  const z = Math.sign(s) * Math.pow(Math.abs(s), exponent) * rz;
  return [cx + x, cz + z];
}

export function catmullRom(points: readonly Vec3[], closed = false): THREE.CatmullRomCurve3 {
  const vectors = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vectors, closed, 'centripetal');
  curve.arcLengthDivisions = 200;
  return curve;
}

export interface ParametricOptions {
  /** When true (default) the U direction wraps seamlessly. */
  closedU?: boolean;
  /** Flip triangle winding (also flips computed normals). */
  flip?: boolean;
}

/**
 * Builds a smooth indexed surface from a function fn(u, v) -> [x, y, z].
 * Default winding gives outward normals for a closed, upright form
 * (U around the body, V from bottom to top).
 */
export function createParametricGeometry(
  segU: number,
  segV: number,
  fn: (u: number, v: number) => Vec3,
  { closedU = true, flip = false }: ParametricOptions = {},
): THREE.BufferGeometry {
  const cols = closedU ? segU : segU + 1;
  const rows = segV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  for (let j = 0; j < rows; j += 1) {
    const v = j / segV;
    for (let i = 0; i < cols; i += 1) {
      const u = i / segU;
      const [x, y, z] = fn(u, v);
      const index = j * cols + i;
      positions[index * 3] = x;
      positions[index * 3 + 1] = y;
      positions[index * 3 + 2] = z;
      uvs[index * 2] = u;
      uvs[index * 2 + 1] = v;
    }
  }

  for (let j = 0; j < segV; j += 1) {
    for (let i = 0; i < segU; i += 1) {
      const nextI = closedU ? (i + 1) % cols : i + 1;
      const a = j * cols + i;
      const b = j * cols + nextI;
      const c = (j + 1) * cols + i;
      const d = (j + 1) * cols + nextI;
      if (flip) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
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

export interface TubeOptions {
  segments?: number;
  radial?: number;
  radius?: (t: number, angle: number) => number;
  closed?: boolean;
}

/**
 * Variable-radius tube along any curve. Radius can vary along the curve and
 * around each cross-section, which is how ribbing and quilted sleeves are made.
 */
export function createTubeGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  { segments = 64, radial = 18, radius = () => 0.05, closed = false }: TubeOptions = {},
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, closed);
  const cols = radial + 1;
  const rows = segments + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  const point = new THREE.Vector3();
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    curve.getPointAt(Math.min(1, t), point);
    const normal = frames.normals[Math.min(i, segments)];
    const binormal = frames.binormals[Math.min(i, segments)];
    for (let j = 0; j <= radial; j += 1) {
      const angle = (j / radial) * Math.PI * 2;
      const r = radius(t, angle);
      const cos = Math.cos(angle) * r;
      const sin = Math.sin(angle) * r;
      const index = i * cols + j;
      positions[index * 3] = point.x + normal.x * cos + binormal.x * sin;
      positions[index * 3 + 1] = point.y + normal.y * cos + binormal.y * sin;
      positions[index * 3 + 2] = point.z + normal.z * cos + binormal.z * sin;
      uvs[index * 2] = t;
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

export interface FrontPatchOptions {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  zAt: (x: number, y: number) => number;
  offset?: number;
  segX?: number;
  segY?: number;
}

/** A decal surface that follows a garment's front, with UVs ready for a canvas print. */
export function createFrontPatchGeometry({
  x0,
  x1,
  y0,
  y1,
  zAt,
  offset = 0.014,
  segX = 16,
  segY = 16,
}: FrontPatchOptions): THREE.BufferGeometry {
  const cols = segX + 1;
  const rows = segY + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  for (let j = 0; j < rows; j += 1) {
    const v = j / segY;
    const y = lerp(y0, y1, v);
    for (let i = 0; i < cols; i += 1) {
      const u = i / segX;
      const x = lerp(x0, x1, u);
      const index = j * cols + i;
      positions[index * 3] = x;
      positions[index * 3 + 1] = y;
      positions[index * 3 + 2] = zAt(x, y) + offset;
      uvs[index * 2] = u;
      uvs[index * 2 + 1] = v;
    }
  }

  for (let j = 0; j < segY; j += 1) {
    for (let i = 0; i < segX; i += 1) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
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

/** Front Z of a superelliptical loft ring, adjusted for a radial scale factor. */
export function frontZAt(
  x: number,
  rx: number,
  rz: number,
  n: number,
  scale = 1,
  cz = 0,
): number {
  const ratio = Math.min(0.999, Math.abs(x) / Math.max(0.0001, rx));
  const z = rz * Math.pow(1 - Math.pow(ratio, n), 1 / n);
  return cz + z * scale;
}

/** Closed curve following a superellipse ring, for trims, collars, and welts. */
export function superellipseRing(
  rx: number,
  rz: number,
  y: number,
  n = 2.4,
  cx = 0,
  cz = 0,
): THREE.CatmullRomCurve3 {
  const points: Vec3[] = [];
  const count = 18;
  for (let i = 0; i < count; i += 1) {
    const theta = (i / count) * Math.PI * 2;
    const [x, z] = superellipse(theta, rx, rz, n, cx, cz);
    points.push([x, y, z]);
  }
  return catmullRom(points, true);
}

/** Multiply a hex colour toward black or white for tonal seams, ribbing and bindings. */
export function tint(hex: string, factor: number): string {
  const color = new THREE.Color(hex);
  color.multiplyScalar(factor);
  return `#${color.getHexString()}`;
}

/** Soft vertical rib profile: raised crowns with shallow valleys between. */
export function ribFactor(theta: number, count: number, depth: number, phase = 0): number {
  return 1 + depth * Math.pow(0.5 + 0.5 * Math.cos(theta * count + phase), 1.2);
}

/** Quilted baffle bulge: 0 at the stitch seams, 1 at the fullest point of each channel. */
export function baffle(value: number): number {
  return Math.pow(Math.abs(Math.sin(Math.PI * value)), 0.58);
}
