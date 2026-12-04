import { evaluateFootCheck } from '../src/logic/footCheck';
import type { ComparisonResult, FootCheck, FootPhoto } from '../src/types';

const okPhoto: FootPhoto = { dataUrl: '', synthetic: true, grid: { n: 1, r: [0], g: [0], b: [0] }, quality: { ok: true, brightness: 120, clippedFraction: 0, sharpness: 200, reasons: [] } };
const badPhoto: FootPhoto = { ...okPhoto, quality: { ok: false, brightness: 120, clippedFraction: 0, sharpness: 5, reasons: ['blurry'] } };
const same: ComparisonResult = { comparedWithDate: '2026-12-03', cellScores: [], maxScore: 5, meanScore: 1, changed: false };
const diff: ComparisonResult = { ...same, maxScore: 60, changed: true };
const allNo = { redness_warmth: 'no', swelling: 'no', skin_break: 'no', pain_numbness: 'no' } as const;
const check = (p: Partial<FootCheck>): FootCheck => ({ id: 'c', date: '2026-12-04', time: '08:00', photos: { left: okPhoto, right: okPhoto }, comparisons: { left: same, right: same }, symptoms: { ...allNo }, ...p });

describe('Foot check outcomes (never reassure, never guess)', () => {
  it('all clear + compared => "no change detected by this tool", never "fine/normal"', () => {
    const r = evaluateFootCheck(check({}));
    expect(r.outcome).toBe('no_change_detected');
    expect(r.findings.every((f) => /does not replace examination/.test(f.message))).toBe(true);
  });
  it('blurry photo => uncertain, even with all symptoms "no"', () => {
    const r = evaluateFootCheck(check({ photos: { left: badPhoto, right: okPhoto } }));
    expect(r.outcome).toBe('uncertain');
    expect(r.findings.map((f) => f.ruleId)).toContain('F-QC-01');
  });
  it('missing foot photo => uncertain', () => {
    expect(evaluateFootCheck(check({ photos: { left: okPhoto } })).outcome).toBe('uncertain');
  });
  it('any symptom "yes" => show doctor, even if the image comparison shows no change', () => {
    const r = evaluateFootCheck(check({ symptoms: { ...allNo, skin_break: 'yes' } }));
    expect(r.outcome).toBe('show_doctor');
    expect(r.findings.find((f) => f.ruleId === 'F-SYM-01')!.message).toMatch(/cannot judge how serious/);
  });
  it('symptom answered "not sure" or missing => uncertain', () => {
    expect(evaluateFootCheck(check({ symptoms: { ...allNo, swelling: 'unsure' } })).outcome).toBe('uncertain');
    expect(evaluateFootCheck(check({ symptoms: { redness_warmth: 'no' } })).outcome).toBe('uncertain');
  });
  it('visual difference => show doctor', () => {
    expect(evaluateFootCheck(check({ comparisons: { left: diff, right: same } })).outcome).toBe('show_doctor');
  });
  it('first usable photos => baseline, no result given', () => {
    expect(evaluateFootCheck(check({ comparisons: {} })).outcome).toBe('baseline');
  });
  it('symptom + bad photo => show doctor wins over uncertain', () => {
    expect(evaluateFootCheck(check({ photos: { left: badPhoto, right: badPhoto }, symptoms: { ...allNo, redness_warmth: 'yes' } })).outcome).toBe('show_doctor');
  });
});
