import { colorGrid, compareGrids } from '../src/logic/compare';
import { redPatch, scale, texturedImage } from './helpers';

const W = 128, H = 160;

describe('Day-to-day comparison (F-CMP-01 / F-CMP-03)', () => {
  const base = texturedImage(W, H, [200, 160, 140], 1);
  it('no change between two captures of the same scene with different noise', () => {
    const r = compareGrids(colorGrid(base, W, H), colorGrid(texturedImage(W, H, [200, 160, 140], 2), W, H), '2026-12-01');
    expect(r.changed).toBe(false);
  });
  it('global lighting change alone is normalised away (no flag)', () => {
    const r = compareGrids(colorGrid(base, W, H), colorGrid(scale(base, 0.85), W, H), '2026-12-01');
    expect(r.changed).toBe(false);
  });
  it('a new red patch is flagged and localised in the heatmap cells', () => {
    const changed = redPatch(base, W, 16, 20, 24);
    const r = compareGrids(colorGrid(base, W, H), colorGrid(changed, W, H), '2026-12-01');
    expect(r.changed).toBe(true);
    const hot = r.cellScores.map((s, k) => ({ s, k })).filter((c) => c.s >= 28).map((c) => c.k);
    // patch at x 16-40 of 128 (cols 2-4 of 16), y 20-44 of 160 (rows 2-4 of 16)
    for (const k of hot) {
      expect(k % 16).toBeGreaterThanOrEqual(1);
      expect(k % 16).toBeLessThanOrEqual(5);
      expect(Math.floor(k / 16)).toBeLessThanOrEqual(5);
    }
    expect(hot.length).toBeGreaterThan(0);
  });
});
