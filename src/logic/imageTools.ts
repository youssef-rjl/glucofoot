// Browser-only helpers: turn a camera frame / uploaded file / synthetic demo image into a FootPhoto.
import type { ComparisonResult, FootCheck, FootPhoto, FootSide } from '../types';
import { assessQuality } from './imageQuality';
import { colorGrid, compareGrids } from './compare';
import { previousUsablePhoto } from './footCheck';

/** Sole outline in a 300x400 box (toes up). Used for the ghost guide AND the synthetic demo images. */
export const FOOT_PATH =
  'M150 388 C108 388 90 352 92 304 C94 258 82 222 80 178 C78 128 92 92 128 78 C162 66 204 78 214 118 C222 152 212 190 210 232 C208 274 216 306 212 336 C208 368 188 388 150 388 Z';
export const TOES = [
  { cx: 108, cy: 60, r: 18 }, { cx: 140, cy: 46, r: 15 }, { cx: 168, cy: 48, r: 13 }, { cx: 192, cy: 58, r: 11 }, { cx: 210, cy: 74, r: 10 },
];

const ANALYSIS_MAX = 256;
const STORE_MAX = 360;

function fit(w: number, h: number, max: number) {
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

export function processImage(src: CanvasImageSource, w: number, h: number, synthetic: boolean): FootPhoto {
  const a = fit(w, h, ANALYSIS_MAX);
  const ca = document.createElement('canvas');
  ca.width = a.w;
  ca.height = a.h;
  const ctx = ca.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0, a.w, a.h);
  const px = ctx.getImageData(0, 0, a.w, a.h).data;
  const s = fit(w, h, STORE_MAX);
  const cs = document.createElement('canvas');
  cs.width = s.w;
  cs.height = s.h;
  cs.getContext('2d')!.drawImage(src, 0, 0, s.w, s.h);
  return { dataUrl: cs.toDataURL('image/jpeg', 0.75), quality: assessQuality(px, a.w, a.h), grid: colorGrid(px, a.w, a.h), synthetic };
}

export function loadFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export function compareWithPrevious(checks: FootCheck[], date: string, side: FootSide, photo: FootPhoto): ComparisonResult | undefined {
  if (!photo.quality.ok) return undefined;
  const prev = previousUsablePhoto(checks, date, side);
  if (!prev) return undefined;
  return compareGrids(prev.photos[side]!.grid, photo.grid, prev.date);
}

// ---------- Synthetic demo images (no real patient image is ever bundled) ----------
export type SyntheticVariant = 'sharp' | 'changed' | 'blurry' | 'dark';

function prng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export function syntheticFoot(variant: SyntheticVariant, seed: number, mirror = false): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 300;
  c.height = 400;
  const ctx = c.getContext('2d')!;
  if (mirror) { ctx.translate(300, 0); ctx.scale(-1, 1); }
  ctx.fillStyle = '#7d8c94';
  ctx.fillRect(0, 0, 300, 400);
  ctx.fillStyle = '#d9a48a';
  ctx.fill(new Path2D(FOOT_PATH));
  for (const t of TOES) { ctx.beginPath(); ctx.arc(t.cx, t.cy, t.r, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(190,130,110,0.35)';
  ctx.beginPath(); ctx.ellipse(150, 330, 42, 38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(150, 130, 52, 30, 0, 0, Math.PI * 2); ctx.fill();
  if (variant === 'changed') {
    ctx.fillStyle = 'rgba(205,40,45,0.75)';
    ctx.beginPath(); ctx.ellipse(118, 138, 26, 20, 0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // fine-grained texture so that a sharp image has real edges
  const img = ctx.getImageData(0, 0, 300, 400);
  const r = prng(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 46;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  if (variant === 'blurry') {
    const small = document.createElement('canvas');
    small.width = 24; small.height = 32;
    const sctx = small.getContext('2d')!;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(c, 0, 0, 24, 32);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, 300, 400);
  }
  if (variant === 'dark') {
    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(0, 0, 300, 400);
  }
  return c;
}
