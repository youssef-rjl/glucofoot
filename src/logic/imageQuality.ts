// Pure, deterministic image quality check. Works on RGBA pixel arrays so it is testable in Node.
// Thresholds are engineering heuristics set on synthetic/test images: NOT clinically calibrated.
import type { QualityReason, QualityResult } from '../types';

export const QC = {
  MIN_SIDE: 64, // px, after downscale
  DARK_MEAN: 45,
  BRIGHT_MEAN: 225,
  MAX_CLIPPED: 0.3,
  MIN_SHARPNESS: 40, // variance of Laplacian, image downscaled to <=256 px
};

export function toGray(rgba: ArrayLike<number>, w: number, h: number): Float32Array {
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  return g;
}

/** Variance of the 4-neighbour Laplacian: low values mean few edges, i.e. a blurry image. */
export function laplacianVariance(gray: Float32Array, w: number, h: number): number {
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = gray[i - 1] + gray[i + 1] + gray[i - w] + gray[i + w] - 4 * gray[i];
      sum += lap;
      sumSq += lap * lap;
      n++;
    }
  }
  if (n === 0) return 0;
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

export function assessQuality(rgba: ArrayLike<number>, w: number, h: number): QualityResult {
  const reasons: QualityReason[] = [];
  if (w < QC.MIN_SIDE || h < QC.MIN_SIDE) {
    return { ok: false, brightness: 0, clippedFraction: 0, sharpness: 0, reasons: ['too_small'] };
  }
  const gray = toGray(rgba, w, h);
  let sum = 0;
  let clipped = 0;
  for (let i = 0; i < gray.length; i++) {
    sum += gray[i];
    if (gray[i] < 8 || gray[i] > 247) clipped++;
  }
  const brightness = sum / gray.length;
  const clippedFraction = clipped / gray.length;
  const sharpness = laplacianVariance(gray, w, h);
  if (brightness < QC.DARK_MEAN) reasons.push('too_dark');
  if (brightness > QC.BRIGHT_MEAN || clippedFraction > QC.MAX_CLIPPED) reasons.push('too_bright');
  if (sharpness < QC.MIN_SHARPNESS) reasons.push('blurry');
  return { ok: reasons.length === 0, brightness, clippedFraction, sharpness, reasons };
}

export const QUALITY_REASON_TEXT: Record<QualityReason, string> = {
  too_dark: 'too dark: move to a brighter place or turn on a light',
  too_bright: 'too bright or over-exposed: move out of direct sun and turn off the flash',
  blurry: 'blurry: hold the phone still, or rest it on something, and tap to focus',
  too_small: 'image too small',
};
