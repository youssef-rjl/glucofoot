import { buildContext, cosine, foodsToLimit, foodsToFavour, improve, mealVector, predict, recommendMeals } from '../src/logic/mealModel';
import { buildSeed, DEFAULT_SETTINGS } from '../src/data/seed';
import type { Meal } from '../src/types';

const seed = buildSeed('2026-12-04');
const S = DEFAULT_SETTINGS;
const ctx = buildContext(seed.meals, seed.readings);
const meal = (items: Meal['items']): Meal => ({ id: 'q', label: 'lunch', items });

describe('Meal AI (RAG over personal history + personalised prior)', () => {
  it('builds the retrieval memory from timed, linked post-meal readings only', () => {
    expect(ctx.memory.map((m) => m.reading.id).sort()).toEqual(['g10', 'g2', 'g3', 'g4', 'g6', 'g7', 'g8']);
    expect(ctx.memory.some((m) => m.reading.id === 'g11')).toBe(false);
    expect(ctx.baseline).toBe(138);
  });
  it('learns a personal sensitivity factor within bounds', () => {
    expect(ctx.sensitivity).toBeGreaterThanOrEqual(0.5);
    expect(ctx.sensitivity).toBeLessThanOrEqual(2);
  });
  it('similar meals are close in vector space', () => {
    const a = mealVector(meal([{ foodId: 'couscous_white', portion: 'large' }, { foodId: 'chicken', portion: 'medium' }]));
    const b = mealVector(meal([{ foodId: 'couscous_white', portion: 'large' }]));
    const c = mealVector(meal([{ foodId: 'salade_tn', portion: 'medium' }]));
    expect(cosine(a, b)).toBeGreaterThan(cosine(a, c));
  });
  it('retrieves the past white-couscous meal and says avoid for a large white couscous', () => {
    const p = predict(meal([{ foodId: 'couscous_white', portion: 'large' }, { foodId: 'chicken', portion: 'medium' }]), ctx, S);
    expect(p.neighbours[0].meal.id).toBe('m2');
    expect(p.predicted).toBeGreaterThanOrEqual(180);
    expect(p.verdict).toBe('avoid');
  });
  it('says eat for a fibre-rich meal', () => {
    const p = predict(meal([{ foodId: 'loubia', portion: 'medium' }, { foodId: 'salade_tn', portion: 'medium' }]), ctx, S);
    expect(p.verdict).not.toBe('avoid');
    expect(p.predicted).toBeLessThan(180);
  });
  it('suggests changes that lower the predicted glucose', () => {
    const s = improve(meal([{ foodId: 'couscous_white', portion: 'large' }, { foodId: 'soda_jus', portion: 'medium' }]), ctx, S);
    expect(s.length).toBeGreaterThan(0);
    expect(s.every((x) => x.delta < 0)).toBe(true);
  });
  it('recommends meals sorted by predicted glucose and lists foods to limit / favour', () => {
    const r = recommendMeals(ctx, S);
    expect(r[0].prediction.predicted).toBeLessThanOrEqual(r[1].prediction.predicted);
    expect(foodsToLimit(ctx, S).map((x) => x.food.id)).toContain('couscous_white');
    expect(foodsToFavour(ctx, S).length).toBeGreaterThan(0);
  });
  it('does not blame non-carbohydrate foods (chicken eaten with white couscous)', () => {
    expect(foodsToLimit(ctx, S).map((x) => x.food.id)).not.toContain('chicken');
  });
  it('with no history, confidence is low and the prior model is used', () => {
    const empty = buildContext([], []);
    const p = predict(meal([{ foodId: 'rice', portion: 'medium' }]), empty, S);
    expect(p.confidence).toBe('low');
    expect(p.retrievalWeight).toBe(0);
  });
});
