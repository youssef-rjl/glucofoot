// Synthetic pixel generators for tests (no real images, no patient data).
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** Textured "skin-like" image with fine detail (sharp). */
export function texturedImage(w: number, h: number, base = [200, 160, 140], seed = 1): Uint8ClampedArray {
  const r = rng(seed);
  const px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const n = (r() - 0.5) * 70;
    px[i * 4] = base[0] + n;
    px[i * 4 + 1] = base[1] + n;
    px[i * 4 + 2] = base[2] + n;
    px[i * 4 + 3] = 255;
  }
  return px;
}

/** Box blur, radius k, applied several times (approximates a strongly out-of-focus photo). */
export function blur(px: Uint8ClampedArray, w: number, h: number, k = 4, passes = 3): Uint8ClampedArray {
  let src = px;
  for (let p = 0; p < passes; p++) {
    const dst = new Uint8ClampedArray(src.length);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        for (let c = 0; c < 4; c++) {
          let s = 0, n = 0;
          for (let dy = -k; dy <= k; dy++)
            for (let dx = -k; dx <= k; dx++) {
              const xx = x + dx, yy = y + dy;
              if (xx >= 0 && yy >= 0 && xx < w && yy < h) { s += src[(yy * w + xx) * 4 + c]; n++; }
            }
          dst[(y * w + x) * 4 + c] = s / n;
        }
    src = dst;
  }
  return src;
}

export function scale(px: Uint8ClampedArray, f: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(px.length);
  for (let i = 0; i < px.length; i++) out[i] = (i % 4 === 3) ? 255 : px[i] * f;
  return out;
}

/** Paint a reddish patch (simulated visual change) into a region. */
export function redPatch(px: Uint8ClampedArray, w: number, x0: number, y0: number, size: number) {
  const out = new Uint8ClampedArray(px);
  for (let y = y0; y < y0 + size; y++)
    for (let x = x0; x < x0 + size; x++) {
      const i = (y * w + x) * 4;
      out[i] = 230; out[i + 1] = 90; out[i + 2] = 90;
    }
  return out;
}
