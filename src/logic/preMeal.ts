// "Before you eat" comparison. A transparent personal-history model: it looks for meals in the
// user's own log with the same composition class and counts how often the linked 2-hour reading
// was at/above the recorded target. It describes the user's data; it never says to eat or not eat.
import type { Finding, GlucoseReading, Meal, Settings } from '../types';
import { isUsable, linkedMeal, mealProfile } from './rules';

export type MealClass = 'low_fibre_refined' | 'with_fibre' | 'other';

export function mealClass(m: Meal): MealClass {
  const p = mealProfile(m);
  if (p.lowFiberRefinedBase) return 'low_fibre_refined';
  if (p.fiberFoods.length > 0) return 'with_fibre';
  return 'other';
}

export const CLASS_TEXT: Record<MealClass, string> = {
  low_fibre_refined: 'a refined-grain or sugary base with no vegetables, legumes or whole grains',
  with_fibre: 'vegetables, legumes or whole grains',
  other: 'no main carbohydrate base logged',
};

export interface ClassStats {
  cls: MealClass;
  total: number;
  aboveTarget: number;
  readingIds: string[];
  mealIds: string[];
}

export function historyStats(meals: Meal[], readings: GlucoseReading[], s: Settings): Record<MealClass, ClassStats> {
  const out: Record<MealClass, ClassStats> = {
    low_fibre_refined: { cls: 'low_fibre_refined', total: 0, aboveTarget: 0, readingIds: [], mealIds: [] },
    with_fibre: { cls: 'with_fibre', total: 0, aboveTarget: 0, readingIds: [], mealIds: [] },
    other: { cls: 'other', total: 0, aboveTarget: 0, readingIds: [], mealIds: [] },
  };
  for (const r of readings.filter((x) => isUsable(x) && x.context === 'post_meal_2h')) {
    const m = linkedMeal(r, meals);
    if (!m) continue;
    const st = out[mealClass(m)];
    st.total++;
    if (r.value >= s.postMealMax) st.aboveTarget++;
    st.readingIds.push(r.id);
    st.mealIds.push(m.id);
  }
  return out;
}

export const MIN_SIMILAR = 2;

export function preMealCheck(draft: Meal, meals: Meal[], readings: GlucoseReading[], s: Settings): Finding[] {
  if (!draft.items.length) return [];
  const cls = mealClass(draft);
  const stats = historyStats(meals.filter((m) => m.id !== draft.id), readings, s);
  const same = stats[cls];
  const out: Finding[] = [];
  if (same.total < MIN_SIMILAR) {
    out.push({
      ruleId: 'P-PRE-02',
      kind: 'uncertain',
      message: `Uncertain: only ${same.total} meal(s) with ${CLASS_TEXT[cls]} have a 2-hour reading in your log. That is not enough to compare. A 2-hour reading after this meal will add to your history.`,
      refs: { readingIds: same.readingIds, mealIds: same.mealIds },
    });
    return out;
  }
  const other: MealClass = cls === 'low_fibre_refined' ? 'with_fibre' : 'low_fibre_refined';
  const o = stats[other];
  const contrast = o.total >= MIN_SIMILAR ? ` For comparison, meals with ${CLASS_TEXT[other]}: ${o.aboveTarget} of ${o.total}.` : '';
  out.push({
    ruleId: 'P-PRE-01',
    kind: 'observation',
    message: `This meal has ${CLASS_TEXT[cls]}. In your log, ${same.aboveTarget} of ${same.total} similar meals were followed by a 2-hour reading at or above your target (${s.postMealMax} mg/dL).${contrast} This describes your own past data; it is not a prediction and not a recommendation.`,
    refs: { readingIds: [...same.readingIds, ...o.readingIds], mealIds: [...same.mealIds, ...o.mealIds] },
  });
  if (cls === 'low_fibre_refined') {
    const hasSugaryDrink = mealProfile(draft).sugaryDrinks.length > 0;
    out.push({
      ruleId: 'P-PRE-03',
      kind: 'discuss_with_doctor',
      message: `Options the ADA Standards highlight, to discuss with your doctor or dietitian: adding vegetables or legumes (e.g. salade, mloukhia, adès), a whole-grain base (e.g. couscous d'orge, khobz chaïr)${hasSugaryDrink ? ', water in place of sweetened drinks' : ''}, and portion size.`,
      refs: { mealIds: same.mealIds },
    });
  }
  return out;
}

export const PRE_MEAL_DISCLAIMER =
  'A comparison with your own log, not a decision about what to eat. Please do not skip meals based on this comparison. Meal changes are best planned with your doctor or dietitian.';
