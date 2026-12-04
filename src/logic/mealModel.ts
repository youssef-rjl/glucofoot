// GlucoFoot Meal AI: a local, personalised glucose-response model (no API, runs in the browser).
//
//  1. Retrieval (RAG over the user's own history): every past meal with a linked 2-hour reading is
//     stored as a (meal vector, measured glucose) pair. For a new meal the most similar past meals
//     are retrieved by cosine similarity on a food/portion/food-group vector.
//  2. Prior model: food-level glucose-rise estimates (approximate values per medium portion,
//     scaled by portion), multiplied by a personal sensitivity factor learnt from the history.
//  3. Blend: prediction = w * (similarity-weighted mean of retrieved readings) + (1 - w) * prior,
//     where w grows with the number and similarity of retrieved meals.
//  4. Decision: verdict from predicted 2-hour glucose vs the user's target, plus counterfactual
//     search (swap / reduce / add / remove items) to find the changes with the largest predicted drop.
import type { GlucoseReading, Meal, MealItem, Portion, Settings } from '../types';
import { FOOD_BY_ID, FOODS } from '../data/foods';
import { isUsable, linkedMeal } from './rules';

/** Approximate 2-hour glucose rise (mg/dL) for a MEDIUM portion. Rough priors, refined per user. */
export const PRIOR_RISE: Record<string, number> = {
  couscous_white: 70, couscous_barley: 40, khobz_white: 55, tabouna: 55, khobz_chair: 30, makrouna: 65, rice: 65,
  chorba_frik: 30, lablabi: 30, loubia: 22, adas: 22, mloukhia: 6, ojja: 6, mechouia: 0, salade_tn: 0, fish: 0,
  chicken: 0, eggs: 0, olive_oil: 0, olives: 0, raib: 10, fruit: 20, dates: 45, bambalouni: 60, brik: 30,
  the_sucre: 35, soda_jus: 45, cafe_sans_sucre: 0, water: 0,
};
const PORTION: Record<Portion, number> = { small: 0.6, medium: 1, large: 1.5 };
const FIBRE_DAMPING = 8; // mg/dL less per vegetable/legume item (fibre slows absorption), max 2 items

export function priorRise(meal: Meal): number {
  let rise = 0;
  let veg = 0;
  for (const it of meal.items) {
    rise += (PRIOR_RISE[it.foodId] ?? 20) * PORTION[it.portion];
    const f = FOOD_BY_ID[it.foodId];
    if (f && (f.groups.includes('vegetable') || f.groups.includes('legume'))) veg++;
  }
  return Math.max(0, rise - FIBRE_DAMPING * Math.min(veg, 2));
}

const GROUPS = ['vegetable', 'legume', 'whole_grain', 'refined_grain', 'protein', 'fat', 'dairy', 'fruit', 'sweet', 'sugary_drink'] as const;

/** Meal embedding: one weight per food (portion-scaled) + food-group totals. */
export function mealVector(meal: Meal): Map<string, number> {
  const v = new Map<string, number>();
  for (const it of meal.items) {
    const w = PORTION[it.portion];
    v.set('f:' + it.foodId, (v.get('f:' + it.foodId) ?? 0) + w);
    for (const g of FOOD_BY_ID[it.foodId]?.groups ?? []) if ((GROUPS as readonly string[]).includes(g)) v.set('g:' + g, (v.get('g:' + g) ?? 0) + 0.6 * w);
  }
  return v;
}

export function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0, na = 0, nb = 0;
  for (const [k, x] of a) { na += x * x; dot += x * (b.get(k) ?? 0); }
  for (const x of b.values()) nb += x * x;
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export interface MemoryEntry { meal: Meal; reading: GlucoseReading; rise: number }

export interface ModelContext {
  baseline: number; // typical pre-meal level (median of fasting/pre-meal readings)
  sensitivity: number; // personal factor learnt from history (observed rise / prior rise)
  memory: MemoryEntry[]; // the retrieval database
}

const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

export function buildContext(meals: Meal[], readings: GlucoseReading[]): ModelContext {
  const usable = readings.filter(isUsable);
  const base = median(usable.filter((r) => r.context === 'fasting' || r.context === 'pre_meal').map((r) => r.value));
  const baseline = Number.isFinite(base) ? base : 110;
  const memory: MemoryEntry[] = [];
  for (const r of usable.filter((x) => x.context === 'post_meal_2h')) {
    const m = linkedMeal(r, meals);
    if (m) memory.push({ meal: m, reading: r, rise: r.value - baseline });
  }
  const ratios = memory.map((e) => ({ p: priorRise(e.meal), o: e.rise })).filter((x) => x.p >= 15).map((x) => x.o / x.p);
  const s = median(ratios);
  return { baseline, sensitivity: Number.isFinite(s) ? Math.min(2, Math.max(0.5, s)) : 1, memory };
}

export type Verdict = 'eat' | 'moderate' | 'avoid';

export interface Neighbour { meal: Meal; reading: GlucoseReading; similarity: number }

export interface Prediction {
  predicted: number;
  modelEstimate: number;
  retrievedEstimate?: number;
  retrievalWeight: number;
  neighbours: Neighbour[];
  verdict: Verdict;
  confidence: 'low' | 'medium' | 'high';
}

export const SIM_MIN = 0.35;

export function predict(meal: Meal, ctx: ModelContext, s: Settings): Prediction {
  const modelEstimate = ctx.baseline + ctx.sensitivity * priorRise(meal);
  const q = mealVector(meal);
  const neighbours = ctx.memory
    .filter((e) => e.meal.id !== meal.id)
    .map((e) => ({ meal: e.meal, reading: e.reading, similarity: cosine(q, mealVector(e.meal)) }))
    .filter((n) => n.similarity >= SIM_MIN)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3);
  let retrievedEstimate: number | undefined;
  let w = 0;
  if (neighbours.length) {
    const sw = neighbours.reduce((a, n) => a + n.similarity, 0);
    retrievedEstimate = neighbours.reduce((a, n) => a + n.similarity * n.reading.value, 0) / sw;
    w = Math.min(0.75, sw / (sw + 1));
  }
  const predicted = Math.round(w * (retrievedEstimate ?? 0) + (1 - w) * modelEstimate);
  const verdict: Verdict = predicted < s.postMealMax - 20 ? 'eat' : predicted < s.postMealMax ? 'moderate' : 'avoid';
  const confidence = neighbours.length >= 2 && neighbours[0].similarity > 0.7 ? 'high' : neighbours.length ? 'medium' : 'low';
  return { predicted, modelEstimate: Math.round(modelEstimate), retrievedEstimate: retrievedEstimate && Math.round(retrievedEstimate), retrievalWeight: Math.round(w * 100) / 100, neighbours, verdict, confidence };
}

// ---------- Counterfactual suggestions ----------
export const SWAPS: Record<string, string> = {
  couscous_white: 'couscous_barley', khobz_white: 'khobz_chair', tabouna: 'khobz_chair', makrouna: 'couscous_barley',
  rice: 'couscous_barley', soda_jus: 'water', the_sucre: 'cafe_sans_sucre', bambalouni: 'fruit', dates: 'fruit', brik: 'ojja',
};

export interface Suggestion { text: string; meal: Meal; predicted: number; delta: number }

export function improve(meal: Meal, ctx: ModelContext, s: Settings): Suggestion[] {
  const base = predict(meal, ctx, s).predicted;
  const name = (id: string) => FOOD_BY_ID[id]?.name ?? id;
  const variants: { text: string; items: MealItem[] }[] = [];
  meal.items.forEach((it, i) => {
    const sw = SWAPS[it.foodId];
    if (sw) variants.push({ text: `Replace ${name(it.foodId)} with ${name(sw)}`, items: meal.items.map((x, j) => (j === i ? { ...x, foodId: sw } : x)) });
    if (it.portion === 'large' && (PRIOR_RISE[it.foodId] ?? 0) > 10) variants.push({ text: `Take a medium portion of ${name(it.foodId)} instead of large`, items: meal.items.map((x, j) => (j === i ? { ...x, portion: 'medium' } : x)) });
    if (FOOD_BY_ID[it.foodId]?.groups.includes('sugary_drink')) variants.push({ text: `Remove ${name(it.foodId)}`, items: meal.items.filter((_, j) => j !== i) });
  });
  if (!meal.items.some((it) => FOOD_BY_ID[it.foodId]?.groups.includes('vegetable'))) variants.push({ text: 'Add a Salade tunisienne', items: [...meal.items, { foodId: 'salade_tn', portion: 'medium' }] });
  return variants
    .map((v) => { const m = { ...meal, id: meal.id + '-cf', items: v.items }; const p = predict(m, ctx, s).predicted; return { text: v.text, meal: m, predicted: p, delta: p - base }; })
    .filter((v) => v.delta <= -5)
    .sort((a, b) => a.delta - b.delta)
    .slice(0, 3);
}

// ---------- What to eat / what to limit ----------
export const TEMPLATES: { name: string; items: MealItem[] }[] = [
  { name: 'Couscous d\'orge, grilled fish, salade méchouia', items: [{ foodId: 'couscous_barley', portion: 'medium' }, { foodId: 'fish', portion: 'medium' }, { foodId: 'mechouia', portion: 'medium' }] },
  { name: 'Lablabi (no bread) with salade tunisienne', items: [{ foodId: 'lablabi', portion: 'medium' }, { foodId: 'salade_tn', portion: 'medium' }] },
  { name: 'Ojja with a small khobz chaïr', items: [{ foodId: 'ojja', portion: 'medium' }, { foodId: 'khobz_chair', portion: 'small' }] },
  { name: 'Loubia, khobz chaïr, salade tunisienne', items: [{ foodId: 'loubia', portion: 'medium' }, { foodId: 'khobz_chair', portion: 'small' }, { foodId: 'salade_tn', portion: 'medium' }] },
  { name: 'Mloukhia with a small khobz chaïr', items: [{ foodId: 'mloukhia', portion: 'medium' }, { foodId: 'khobz_chair', portion: 'small' }] },
  { name: 'Adès (lentils) with salade méchouia', items: [{ foodId: 'adas', portion: 'medium' }, { foodId: 'mechouia', portion: 'medium' }] },
  { name: 'Chorba frik with grilled chicken', items: [{ foodId: 'chorba_frik', portion: 'medium' }, { foodId: 'chicken', portion: 'medium' }] },
  { name: 'Raïb with fresh fruit', items: [{ foodId: 'raib', portion: 'medium' }, { foodId: 'fruit', portion: 'small' }] },
];

export function recommendMeals(ctx: ModelContext, s: Settings, n = 3) {
  return TEMPLATES.map((t) => ({ name: t.name, meal: { id: 'tpl', label: 'lunch' as const, items: t.items } }))
    .map((t) => ({ ...t, prediction: predict(t.meal, ctx, s) }))
    .sort((a, b) => a.prediction.predicted - b.prediction.predicted)
    .slice(0, n);
}

/** Foods ranked by personal impact (mean measured 2 h reading of meals containing them), prior as fallback. */
export function foodImpact(ctx: ModelContext) {
  const seen = new Map<string, number[]>();
  for (const e of ctx.memory) for (const it of e.meal.items) seen.set(it.foodId, [...(seen.get(it.foodId) ?? []), e.reading.value]);
  return FOODS.filter((f) => (PRIOR_RISE[f.id] ?? 0) > 0 || seen.has(f.id)).map((f) => {
    const vals = seen.get(f.id);
    return { food: f, personal: vals ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : undefined, n: vals?.length ?? 0, prior: PRIOR_RISE[f.id] ?? 0 };
  });
}

export function foodsToLimit(ctx: ModelContext, s: Settings) {
  // Only carbohydrate foods can be blamed: a protein eaten with white couscous must not inherit its readings.
  return foodImpact(ctx).filter((x) => x.prior >= 20 && (x.personal !== undefined ? x.personal >= s.postMealMax : x.prior >= 45))
    .sort((a, b) => (b.personal ?? ctx.baseline + b.prior) - (a.personal ?? ctx.baseline + a.prior)).slice(0, 5);
}

export function foodsToFavour(ctx: ModelContext, s: Settings) {
  return foodImpact(ctx).filter((x) => x.food.fiberSource && (x.personal !== undefined ? x.personal < s.postMealMax - 10 : x.prior <= 25))
    .sort((a, b) => (a.personal ?? ctx.baseline + a.prior) - (b.personal ?? ctx.baseline + b.prior)).slice(0, 5);
}
