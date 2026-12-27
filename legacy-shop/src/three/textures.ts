import * as THREE from 'three';

type BumpKind = 'ripstop' | 'fleece' | 'jersey' | 'rib' | 'knit' | 'twill' | 'canvas' | 'zip';

const BUMP_SIZE = 256;
const bumpCache = new Map<string, THREE.CanvasTexture>();
const printCache = new Map<string, THREE.CanvasTexture>();

function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available in this browser.');
  return [canvas, ctx];
}

function fillNoise(ctx: CanvasRenderingContext2D, size: number, seed: number, contrast: number): void {
  const random = mulberry32(seed);
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.round(128 + (random() - 0.5) * contrast);
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

function drawFabricPattern(ctx: CanvasRenderingContext2D, kind: BumpKind, size: number): void {
  const random = mulberry32(kind.length * 7919 + 17);

  switch (kind) {
    case 'ripstop': {
      fillNoise(ctx, size, 11, 34);
      for (let x = 0; x <= size; x += 16) {
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.fillRect(x, 0, 1.5, size);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(x + 1.5, 0, 1, size);
      }
      for (let y = 0; y <= size; y += 16) {
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.fillRect(0, y, size, 1.5);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(0, y + 1.5, size, 1);
      }
      break;
    }
    case 'fleece': {
      fillNoise(ctx, size, 23, 52);
      for (let i = 0; i < 1500; i += 1) {
        const x = random() * size;
        const y = random() * size;
        const radius = 1 + random() * 2.4;
        ctx.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'jersey': {
      fillNoise(ctx, size, 37, 20);
      for (let x = 0; x < size; x += 4) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(x, 0, 1.2, size);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(x + 2, 0, 1.2, size);
      }
      break;
    }
    case 'rib': {
      fillNoise(ctx, size, 41, 18);
      for (let x = 0; x < size; x += 8) {
        const gradient = ctx.createLinearGradient(x, 0, x + 8, 0);
        gradient.addColorStop(0, 'rgba(0,0,0,0.45)');
        gradient.addColorStop(0.45, 'rgba(255,255,255,0.42)');
        gradient.addColorStop(1, 'rgba(0,0,0,0.45)');
        ctx.fillStyle = gradient;
        ctx.fillRect(x, 0, 8, size);
      }
      break;
    }
    case 'knit': {
      fillNoise(ctx, size, 53, 30);
      const stepX = 16;
      const stepY = 14;
      for (let row = 0; row < size / stepY + 1; row += 1) {
        for (let col = -1; col < size / stepX + 1; col += 1) {
          const cx = col * stepX + (row % 2 === 0 ? 0 : stepX / 2);
          const cy = row * stepY;
          ctx.strokeStyle = 'rgba(255,255,255,0.30)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy);
          ctx.lineTo(cx, cy + 9);
          ctx.lineTo(cx + 4, cy);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(0,0,0,0.24)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx - 3, cy + 11);
          ctx.lineTo(cx, cy + 15);
          ctx.lineTo(cx + 3, cy + 11);
          ctx.stroke();
        }
      }
      break;
    }
    case 'twill': {
      fillNoise(ctx, size, 67, 22);
      for (let offset = -size; offset < size * 2; offset += 6) {
        ctx.strokeStyle = 'rgba(255,255,255,0.30)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(offset, 0);
        ctx.lineTo(offset + size, size);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.24)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(offset + 3, 0);
        ctx.lineTo(offset + size + 3, size);
        ctx.stroke();
      }
      break;
    }
    case 'canvas': {
      fillNoise(ctx, size, 79, 30);
      for (let p = 0; p <= size; p += 5) {
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        ctx.fillRect(p, 0, 1, size);
        ctx.fillRect(0, p, size, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(p + 2, 0, 1, size);
        ctx.fillRect(0, p + 2, size, 1);
      }
      break;
    }
    case 'zip': {
      fillNoise(ctx, size, 83, 16);
      for (let y = 0; y < size; y += 8) {
        for (let x = 0; x < size; x += 8) {
          const offset = (y / 8) % 2 === 0 ? 0 : 4;
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillRect(x + offset, y + 1, 5, 4);
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.fillRect(x + offset, y + 5, 5, 2);
        }
      }
      break;
    }
  }
}

/** Tileable bump maps for the garment finishes. Cached by kind and repeat. */
export function getBumpTexture(kind: BumpKind, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const key = `${kind}:${repeatX}:${repeatY}`;
  const cached = bumpCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(BUMP_SIZE, BUMP_SIZE);
  drawFabricPattern(ctx, kind, BUMP_SIZE);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  bumpCache.set(key, texture);
  return texture;
}

function spacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  spacing: number,
): void {
  const widths = [...text].map((character) => ctx.measureText(character).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (text.length - 1);
  let cursor = centerX - total / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  [...text].forEach((character, index) => {
    ctx.fillText(character, cursor, centerY);
    cursor += widths[index] + spacing;
  });
}

function finishPrintTexture(texture: THREE.CanvasTexture): THREE.CanvasTexture {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function getWordmarkTexture(color: string): THREE.CanvasTexture {
  const key = `wordmark:${color}`;
  const cached = printCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(512, 160);
  ctx.clearRect(0, 0, 512, 160);
  ctx.fillStyle = color;
  ctx.font = '900 88px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MORPH°', 256, 84);
  const texture = finishPrintTexture(new THREE.CanvasTexture(canvas));
  printCache.set(key, texture);
  return texture;
}

export function getTeePrintTexture(color: string): THREE.CanvasTexture {
  const key = `tee:${color}`;
  const cached = printCache.get(key);
  if (cached) return cached;

  const width = 768;
  const height = 640;
  const [canvas, ctx] = makeCanvas(width, height);
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  // Orbit emblem: a thick ring with an inclined orbit and a small satellite.
  const cx = width / 2;
  const cy = 190;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.38);
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.ellipse(0, 0, 150, 42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx + 118, cy - 82, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '900 136px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MORPH°', cx, 396);

  ctx.font = '700 27px Archivo, "Helvetica Neue", Arial, sans-serif';
  spacedText(ctx, 'SOFT OBJECTS / DROP 01', cx, 508, 5.2);

  ctx.fillRect(cx - 226, 556, 74, 5);
  ctx.fillRect(cx + 152, 556, 74, 5);

  const texture = finishPrintTexture(new THREE.CanvasTexture(canvas));
  printCache.set(key, texture);
  return texture;
}

export function getCapPrintTexture(color: string): THREE.CanvasTexture {
  const key = `cap:${color}`;
  const cached = printCache.get(key);
  if (cached) return cached;

  const width = 512;
  const height = 220;
  const [canvas, ctx] = makeCanvas(width, height);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = color;
  ctx.font = '900 104px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MORPH°', width / 2, 98);
  ctx.fillRect(width / 2 - 96, 168, 192, 8);
  const texture = finishPrintTexture(new THREE.CanvasTexture(canvas));
  printCache.set(key, texture);
  return texture;
}
