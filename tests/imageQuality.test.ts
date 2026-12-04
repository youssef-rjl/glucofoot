import { assessQuality } from '../src/logic/imageQuality';
import { blur, scale, texturedImage } from './helpers';

const W = 128, H = 160;

describe('Image quality gate (F-QC-01)', () => {
  it('accepts a sharp, well-lit synthetic image', () => {
    const q = assessQuality(texturedImage(W, H), W, H);
    expect(q.ok).toBe(true);
    expect(q.reasons).toEqual([]);
  });
  it('rejects a blurred version of the same image as "blurry"', () => {
    const q = assessQuality(blur(texturedImage(W, H), W, H), W, H);
    expect(q.ok).toBe(false);
    expect(q.reasons).toContain('blurry');
  });
  it('rejects an under-exposed image as "too_dark"', () => {
    const q = assessQuality(scale(texturedImage(W, H), 0.15), W, H);
    expect(q.reasons).toContain('too_dark');
    expect(q.ok).toBe(false);
  });
  it('rejects an over-exposed image as "too_bright"', () => {
    const q = assessQuality(texturedImage(W, H, [250, 250, 250]), W, H);
    expect(q.reasons).toContain('too_bright');
  });
  it('rejects a tiny image', () => {
    expect(assessQuality(texturedImage(20, 20), 20, 20).reasons).toEqual(['too_small']);
  });
});
