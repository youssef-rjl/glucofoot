import { mealClass, preMealCheck, PRE_MEAL_DISCLAIMER } from '../src/logic/preMeal';
import { buildSeed, DEFAULT_SETTINGS } from '../src/data/seed';
import type { Meal } from '../src/types';

const seed = buildSeed('2026-12-04');
const S = DEFAULT_SETTINGS;
const draft = (items: Meal['items']): Meal => ({ id: 'draft', label: 'lunch', time: '2026-12-04T13:00', items });

describe('Before-you-eat comparison (P-PRE-01/02/03)', () => {
  it('classifies meals by composition', () => {
    expect(mealClass(draft([{ foodId: 'couscous_white', portion: 'large' }]))).toBe('low_fibre_refined');
    expect(mealClass(draft([{ foodId: 'couscous_white', portion: 'large' }, { foodId: 'salade_tn', portion: 'small' }]))).toBe('with_fibre');
    expect(mealClass(draft([{ foodId: 'fish', portion: 'medium' }]))).toBe('other');
  });
  it('counts the user\'s own similar meals: 3 of 3 above target vs 0 of 4 with fibre (seed)', () => {
    const f = preMealCheck(draft([{ foodId: 'couscous_white', portion: 'large' }, { foodId: 'chicken', portion: 'medium' }]), seed.meals, seed.readings, S);
    const obs = f.find((x) => x.ruleId === 'P-PRE-01')!;
    expect(obs.message).toMatch(/3 of 3 similar meals/);
    expect(obs.message).toMatch(/0 of 4/);
    expect(obs.message).toMatch(/not a prediction and not a recommendation/);
    expect(obs.refs.readingIds).toEqual(expect.arrayContaining(['g2', 'g3', 'g8']));
    expect(f.find((x) => x.ruleId === 'P-PRE-03')?.message).toMatch(/to discuss with your doctor or dietitian/);
  });
  it('never uses untimed readings (g11) in the comparison', () => {
    const f = preMealCheck(draft([{ foodId: 'couscous_white', portion: 'large' }]), seed.meals, seed.readings, S);
    expect(f.flatMap((x) => x.refs.readingIds ?? [])).not.toContain('g11');
  });
  it('too little history => uncertain, no comparison (P-PRE-02)', () => {
    const f = preMealCheck(draft([{ foodId: 'couscous_white', portion: 'large' }]), [], [], S);
    expect(f.map((x) => x.ruleId)).toEqual(['P-PRE-02']);
    expect(f[0].kind).toBe('uncertain');
  });
  it('meal with fibre gets the comparison but no options list', () => {
    const f = preMealCheck(draft([{ foodId: 'loubia', portion: 'medium' }, { foodId: 'salade_tn', portion: 'small' }]), seed.meals, seed.readings, S);
    expect(f.map((x) => x.ruleId)).toEqual(['P-PRE-01']);
  });
  it('never tells the user to eat or not eat', () => {
    const msgs = [PRE_MEAL_DISCLAIMER, ...['couscous_white', 'loubia', 'dates', 'soda_jus', 'fish'].flatMap((id) =>
      preMealCheck(draft([{ foodId: id, portion: 'large' }]), seed.meals, seed.readings, S).map((f) => f.message))];
    for (const m of msgs) expect(m).not.toMatch(/\b(do not eat|don't eat|you should|you must|eat only|not allowed)\b/i);
  });
});
