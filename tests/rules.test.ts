import { evaluateMeal, evaluatePatterns, evaluateReading, RULES } from '../src/logic/rules';
import { buildSeed, DEFAULT_SETTINGS } from '../src/data/seed';
import { SOURCES } from '../src/logic/sources';
import type { GlucoseReading } from '../src/types';

const S = DEFAULT_SETTINGS;
const r = (p: Partial<GlucoseReading>): GlucoseReading => ({ id: 'x', value: 120, time: '2026-12-03T07:00', context: 'fasting', tags: [], ...p });

describe('Glucose reading rules', () => {
  it('G-DATA-01: reading without time is excluded and says uncertain', () => {
    const f = evaluateReading(r({ time: undefined }), S);
    expect(f).toHaveLength(1);
    expect(f[0].ruleId).toBe('G-DATA-01');
    expect(f[0].kind).toBe('excluded');
    expect(f[0].message).toMatch(/uncertain/i);
  });
  it('G-DATA-01: reading without context is excluded', () => {
    expect(evaluateReading(r({ context: undefined }), S)[0].ruleId).toBe('G-DATA-01');
  });
  it('G-DATA-02: implausible value is excluded', () => {
    expect(evaluateReading(r({ value: 900 }), S)[0].ruleId).toBe('G-DATA-02');
    expect(evaluateReading(r({ value: 5 }), S)[0].ruleId).toBe('G-DATA-02');
  });
  it('G-LOW-01: <70 always says show your doctor, no treatment advice', () => {
    const f = evaluateReading(r({ value: 62 }), S)[0];
    expect(f.ruleId).toBe('G-LOW-01');
    expect(f.kind).toBe('show_doctor');
    expect(f.message).toMatch(/show this to your doctor/i);
    expect(f.message).toMatch(/does not give treatment advice/i);
  });
  it('G-FAST-01 / G-POST-01 use the targets in settings (individualisable)', () => {
    expect(evaluateReading(r({ value: 135 }), S)[0].ruleId).toBe('G-FAST-01');
    expect(evaluateReading(r({ value: 135 }), { ...S, fastingMax: 140, targetSource: 'doctor' })).toEqual([]);
    expect(evaluateReading(r({ value: 190, context: 'post_meal_2h' }), S)[0].ruleId).toBe('G-POST-01');
  });
  it('in-range reading produces no finding (no "normal"/"good" label)', () => {
    expect(evaluateReading(r({ value: 110 }), S)).toEqual([]);
  });
});

describe('Meal composition rules', () => {
  it('M-FIBER-02 + M-REFINED-01 for large white couscous without vegetables', () => {
    const ids = evaluateMeal({ id: 'm', label: 'lunch', time: '2026-12-03T13:00', items: [{ foodId: 'couscous_white', portion: 'large' }] }).map((f) => f.ruleId);
    expect(ids).toContain('M-FIBER-02');
    expect(ids).toContain('M-REFINED-01');
  });
  it('M-FIBER-01 lists fibre sources (mloukhia, salade)', () => {
    const f = evaluateMeal({ id: 'm', label: 'lunch', time: '2026-12-03T13:00', items: [{ foodId: 'mloukhia', portion: 'medium' }, { foodId: 'salade_tn', portion: 'small' }] });
    expect(f[0].ruleId).toBe('M-FIBER-01');
    expect(f[0].message).toMatch(/Mloukhia/);
  });
  it('M-SUGAR-01 for sweetened tea', () => {
    expect(evaluateMeal({ id: 'm', label: 'snack', time: '2026-12-03T16:00', items: [{ foodId: 'the_sucre', portion: 'medium' }] }).map((f) => f.ruleId)).toContain('M-SUGAR-01');
  });
  it('M-DATA-01 for a meal without time', () => {
    expect(evaluateMeal({ id: 'm', label: 'snack', items: [{ foodId: 'dates', portion: 'small' }] }).map((f) => f.ruleId)).toContain('M-DATA-01');
  });
});

describe('Pattern rules on the synthetic seed', () => {
  const seed = buildSeed('2026-12-04');
  const p = evaluatePatterns(seed.readings, seed.meals, S);
  it('P-POST-01 found 3 times (refined/sugary low-fibre meals followed by high post-meal value)', () => {
    const f = p.find((x) => x.ruleId === 'P-POST-01')!;
    expect(f.kind).toBe('discuss_with_doctor');
    expect(f.refs.readingIds!.sort()).toEqual(['g2', 'g3', 'g8']);
    expect(f.message).toMatch(/not a proven cause/);
  });
  it('P-FAST-01 found on 2 days', () => {
    expect(p.find((x) => x.ruleId === 'P-FAST-01')?.message).toMatch(/2 different days/);
  });
  it('the untimed reading g11 is never used in a pattern', () => {
    expect(p.flatMap((x) => x.refs.readingIds ?? [])).not.toContain('g11');
  });
  it('D-COVER-01: fewer than 3 usable readings => uncertain, no pattern', () => {
    const f = evaluatePatterns([r({ id: 'a' }), r({ id: 'b', time: undefined })], [], S);
    expect(f.map((x) => x.ruleId)).toEqual(['D-COVER-01']);
    expect(f[0].kind).toBe('uncertain');
  });
  it('a single occurrence is not called a pattern', () => {
    const one = evaluatePatterns([
      r({ id: 'a' }), r({ id: 'b', value: 110, time: '2026-12-03T12:00', context: 'pre_meal' }),
      r({ id: 'c', value: 200, time: '2026-12-03T15:00', context: 'post_meal_2h', mealId: 'm' }),
    ], [{ id: 'm', label: 'lunch', time: '2026-12-03T13:00', items: [{ foodId: 'rice', portion: 'large' }] }], S);
    expect(one[0].kind).toBe('observation');
    expect(one[0].message).toMatch(/not a pattern/);
  });
});

describe('Traceability', () => {
  it('every rule has a title and an existing source', () => {
    for (const rule of Object.values(RULES)) {
      expect(rule.title.length).toBeGreaterThan(5);
      expect(SOURCES[rule.sourceId]).toBeDefined();
    }
  });
});
