// Day-to-day comparison of two photos of the same foot on a coarse colour grid.
// Explainability: the per-cell score IS the heatmap; nothing is hidden in a model.
// Heuristic only: sensitive to framing and lighting (mitigated by the ghost outline + brightness
// normalisation). It flags differences for a clinician to look at; it never identifies a lesion.
import type { ColorGrid, ComparisonResult } from '../types';

export const CMP = { N: 16, CELL_THRESHOLD: 28, MEAN_THRESHOLD: 9 };

export function colorGrid(rgba: ArrayLike<number>, w: number, h: number, n = CMP.N): ColorGrid {
  const r = new Array(n * n).fill(0);
  const g = new Array(n * n).fill(0);
  const b = new Array(n * n).fill(0);
  const c = new Array(n * n).fill(0);
  for (let y = 0; y < h; y++) {
    const cy = Math.min(n - 1, Math.floor((y / h) * n));
    for (let x = 0; x < w; x++) {
      const cx = Math.min(n - 1, Math.floor((x / w) * n));
      const k = cy * n + cx;
      const i = (y * w + x) * 4;
      r[k] += rgba[i];
      g[k] += rgba[i + 1];
      b[k] += rgba[i + 2];
      c[k]++;
    }
  }
  for (let k = 0; k < n * n; k++) {
    const d = c[k] || 1;
    r[k] = Math.round(r[k] / d);
    g[k] = Math.round(g[k] / d);
    b[k] = Math.round(b[k] / d);
  }
  return { n, r, g, b };
}

function luma(grid: ColorGrid, k: number) {
  return 0.299 * grid.r[k] + 0.587 * grid.g[k] + 0.114 * grid.b[k];
}

export function compareGrids(prev: ColorGrid, cur: ColorGrid, comparedWithDate: string): ComparisonResult {
  const n = Math.min(prev.n, cur.n);
  const cells = n * n;
  const meanL = (gr: ColorGrid) => {
    let s = 0;
    for (let k = 0; k < cells; k++) s += luma(gr, k);
    return s / cells;
  };
  const mp = meanL(prev) || 1;
  const mc = meanL(cur) || 1;
  const cellScores: number[] = [];
  for (let k = 0; k < cells; k++) {
    // brightness-normalised luma difference + redness index difference (R minus mean of G,B)
    const lp = (luma(prev, k) / mp) * 128;
    const lc = (luma(cur, k) / mc) * 128;
    const redP = prev.r[k] - (prev.g[k] + prev.b[k]) / 2;
    const redC = cur.r[k] - (cur.g[k] + cur.b[k]) / 2;
    cellScores.push(Math.round(0.5 * Math.abs(lc - lp) + Math.abs(redC - redP)));
  }
  const maxScore = Math.max(...cellScores);
  const meanScore = cellScores.reduce((a, b) => a + b, 0) / cells;
  return {
    comparedWithDate,
    cellScores,
    maxScore,
    meanScore: Math.round(meanScore * 10) / 10,
    changed: maxScore >= CMP.CELL_THRESHOLD || meanScore >= CMP.MEAN_THRESHOLD,
  };
}
