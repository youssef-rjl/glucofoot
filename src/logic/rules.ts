// Deterministic rule engine for meals and glucose. Every Finding carries a rule ID that maps to
// RULES (title + source). No rule gives food prescriptions, dosing or treatment advice.
import type { Finding, GlucoseReading, Meal, Settings } from '../types';
import { FOOD_BY_ID } from '../data/foods';

export interface RuleDef {
  id: string;
  title: string;
  sourceId: string;
}

export const RULES: Record<string, RuleDef> = {
  'G-DATA-01': { id: 'G-DATA-01', title: 'Reading without time or context is excluded from interpretation', sourceId: 'ADA_DATA' },
  'G-DATA-02': { id: 'G-DATA-02', title: 'Implausible value (<20 or >600 mg/dL) is excluded, entry to be checked', sourceId: 'ADA_DATA' },
  'G-LOW-01': { id: 'G-LOW-01', title: 'Reading below 70 mg/dL (ADA hypoglycemia threshold)', sourceId: 'ADA_GLYCEMIC' },
  'G-FAST-01': { id: 'G-FAST-01', title: 'Fasting / pre-meal reading above the recorded target', sourceId: 'ADA_GLYCEMIC' },
  'G-POST-01': { id: 'G-POST-01', title: '2-hour post-meal reading above the recorded target', sourceId: 'ADA_GLYCEMIC' },
  'P-POST-01': { id: 'P-POST-01', title: 'Repeated post-meal readings above target after low-fibre / refined-base meals', sourceId: 'ADA_NUTRITION' },
  'P-FAST-01': { id: 'P-FAST-01', title: 'Fasting readings above target on 2 or more days', sourceId: 'ADA_GLYCEMIC' },
  'D-COVER-01': { id: 'D-COVER-01', title: 'Too few usable readings to describe patterns', sourceId: 'ADA_DATA' },
  'M-FIBER-01': { id: 'M-FIBER-01', title: 'Meal includes fibre sources', sourceId: 'ADA_NUTRITION' },
  'M-FIBER-02': { id: 'M-FIBER-02', title: 'No vegetables, legumes or whole grains logged in the meal', sourceId: 'ADA_NUTRITION' },
  'M-REFINED-01': { id: 'M-REFINED-01', title: 'Large portion of a refined-grain staple', sourceId: 'ADA_NUTRITION' },
  'M-SUGAR-01': { id: 'M-SUGAR-01', title: 'Sugar-sweetened drink logged', sourceId: 'ADA_NUTRITION' },
  'M-DATA-01': { id: 'M-DATA-01', title: 'Meal without time cannot be linked to readings', sourceId: 'ADA_DATA' },
  'F-QC-01': { id: 'F-QC-01', title: 'Photo not usable (quality check failed)', sourceId: 'TOOL_QC' },
  'F-SYM-01': { id: 'F-SYM-01', title: 'Symptom reported in the daily checklist', sourceId: 'IWGDF_PREVENTION' },
  'F-SYM-02': { id: 'F-SYM-02', title: 'Checklist incomplete or answered "not sure"', sourceId: 'IWGDF_PREVENTION' },
  'F-CMP-01': { id: 'F-CMP-01', title: 'Visual difference detected versus previous check', sourceId: 'TOOL_CMP' },
  'F-CMP-02': { id: 'F-CMP-02', title: 'No previous usable photo: baseline saved, no comparison', sourceId: 'TOOL_CMP' },
  'F-CMP-03': { id: 'F-CMP-03', title: 'No change detected by the tool (does not replace examination)', sourceId: 'TOOL_CMP' },
  'F-PHOTO-01': { id: 'F-PHOTO-01', title: 'No usable photo for a foot in this check', sourceId: 'IWGDF_PREVENTION' },
  'F-DAILY-01': { id: 'F-DAILY-01', title: 'Days without a foot check in the period', sourceId: 'IWGDF_PREVENTION' },
  'P-PRE-01': { id: 'P-PRE-01', title: 'Before-you-eat comparison with similar meals in the personal log', sourceId: 'ADA_NUTRITION' },
  'P-PRE-02': { id: 'P-PRE-02', title: 'Not enough similar meals with a 2-hour reading to compare', sourceId: 'ADA_DATA' },
  'P-PRE-03': { id: 'P-PRE-03', title: 'Meal-composition options highlighted by the ADA Standards (to discuss)', sourceId: 'ADA_NUTRITION' },
};

export const CONTEXT_LABEL: Record<string, string> = {
  fasting: 'fasting',
  pre_meal: 'before meal',
  post_meal_2h: '2 h after meal',
  other: 'other time',
};

const MIN_PLAUSIBLE = 20;
const MAX_PLAUSIBLE = 600;
const LOW = 70;

export function minutesBetween(a: string, b: string): number {
  return (new Date(b).getTime() - new Date(a).getTime()) / 60000;
}

/** A reading is usable for interpretation only when it has a time, a context and a plausible value. */
export function isUsable(r: GlucoseReading): boolean {
  return !!r.time && !!r.context && r.value >= MIN_PLAUSIBLE && r.value <= MAX_PLAUSIBLE;
}

/** Find the meal a post-meal reading refers to: explicit link, else a timed meal 90-150 min before. */
export function linkedMeal(r: GlucoseReading, meals: Meal[]): Meal | undefined {
  if (r.mealId) return meals.find((m) => m.id === r.mealId);
  if (!r.time || r.context !== 'post_meal_2h') return undefined;
  return meals.find((m) => m.time && minutesBetween(m.time, r.time!) >= 90 && minutesBetween(m.time, r.time!) <= 150);
}

export interface MealProfile {
  fiberFoods: string[];
  refinedLarge: string[];
  sugaryDrinks: string[];
  hasVegetable: boolean;
  hasProtein: boolean;
  carbBases: string[];
  lowFiberRefinedBase: boolean;
}

export function mealProfile(meal: Meal): MealProfile {
  const foods = meal.items.map((i) => ({ item: i, food: FOOD_BY_ID[i.foodId] })).filter((x) => x.food);
  const fiberFoods = foods.filter((x) => x.food.fiberSource).map((x) => x.food.name);
  const refinedLarge = foods.filter((x) => x.food.carbBase === 'refined_grain' && x.item.portion === 'large').map((x) => x.food.name);
  const sugaryDrinks = foods.filter((x) => x.food.groups.includes('sugary_drink')).map((x) => x.food.name);
  const carbBases = [...new Set(foods.map((x) => x.food.carbBase).filter((c) => c !== 'none'))];
  const hasRefinedOrSugar = carbBases.includes('refined_grain') || carbBases.includes('sugar');
  return {
    fiberFoods,
    refinedLarge,
    sugaryDrinks,
    hasVegetable: foods.some((x) => x.food.groups.includes('vegetable')),
    hasProtein: foods.some((x) => x.food.groups.includes('protein') || x.food.groups.includes('legume')),
    carbBases,
    lowFiberRefinedBase: hasRefinedOrSugar && fiberFoods.length === 0,
  };
}

export function evaluateMeal(meal: Meal): Finding[] {
  const p = mealProfile(meal);
  const out: Finding[] = [];
  const refs = { mealIds: [meal.id] };
  if (!meal.time) {
    out.push({ ruleId: 'M-DATA-01', kind: 'excluded', message: 'This meal has no time, so it cannot be linked to glucose readings. Add the time if you remember it.', refs });
  }
  if (p.fiberFoods.length > 0) {
    out.push({ ruleId: 'M-FIBER-01', kind: 'observation', message: `Fibre sources logged: ${p.fiberFoods.join(', ')}.`, refs });
  } else if (meal.items.length > 0) {
    out.push({ ruleId: 'M-FIBER-02', kind: 'observation', message: 'No vegetables, legumes or whole grains logged in this meal. The ADA Standards highlight fibre-rich carbohydrate sources; you can discuss options with your doctor or dietitian.', refs });
  }
  if (p.refinedLarge.length > 0) {
    out.push({ ruleId: 'M-REFINED-01', kind: 'observation', message: `Large portion of a refined-grain staple: ${p.refinedLarge.join(', ')}. Portion and carbohydrate quality are topics to review with your care team.`, refs });
  }
  if (p.sugaryDrinks.length > 0) {
    out.push({ ruleId: 'M-SUGAR-01', kind: 'observation', message: `Sugar-sweetened drink logged: ${p.sugaryDrinks.join(', ')}. The ADA Standards list water as the preferred alternative to sugar-sweetened drinks.`, refs });
  }
  return out;
}

export function evaluateReading(r: GlucoseReading, s: Settings): Finding[] {
  const refs = { readingIds: [r.id] };
  if (!r.time || !r.context) {
    const missing = [!r.time && 'time', !r.context && 'context (fasting / before meal / 2 h after meal)'].filter(Boolean).join(' and ');
    return [{ ruleId: 'G-DATA-01', kind: 'excluded', message: `Uncertain: this reading has no ${missing}. It is kept in your log but not used in any pattern. Add the missing information, or show it to your doctor as it is.`, refs }];
  }
  if (r.value < MIN_PLAUSIBLE || r.value > MAX_PLAUSIBLE) {
    return [{ ruleId: 'G-DATA-02', kind: 'excluded', message: `Uncertain: ${r.value} mg/dL is outside the range this tool accepts (${MIN_PLAUSIBLE}-${MAX_PLAUSIBLE}). Please check the entry and your meter. Show this to your doctor if the value is confirmed.`, refs }];
  }
  if (r.value < LOW) {
    return [{ ruleId: 'G-LOW-01', kind: 'show_doctor', message: `${r.value} mg/dL is below 70 mg/dL, the ADA hypoglycemia threshold. Follow the plan your care team gave you for low readings and show this to your doctor. If you feel unwell, seek medical help. This tool does not give treatment advice.`, refs }];
  }
  if ((r.context === 'fasting' || r.context === 'pre_meal') && r.value > s.fastingMax) {
    return [{ ruleId: 'G-FAST-01', kind: 'observation', message: `${r.value} mg/dL (${CONTEXT_LABEL[r.context]}) is above the target recorded in settings (${s.fastingMin}-${s.fastingMax} mg/dL).`, refs }];
  }
  if (r.context === 'post_meal_2h' && r.value >= s.postMealMax) {
    return [{ ruleId: 'G-POST-01', kind: 'observation', message: `${r.value} mg/dL 2 h after a meal is at or above the target recorded in settings (<${s.postMealMax} mg/dL).`, refs }];
  }
  return [];
}

/** Cross-day patterns. A single occurrence is never called a pattern. */
export function evaluatePatterns(readings: GlucoseReading[], meals: Meal[], s: Settings): Finding[] {
  const usable = readings.filter(isUsable);
  const out: Finding[] = [];
  if (usable.length < 3) {
    out.push({ ruleId: 'D-COVER-01', kind: 'uncertain', message: `Only ${usable.length} usable reading(s) in this period. Not enough data to describe patterns.`, refs: { readingIds: usable.map((r) => r.id) } });
    return out;
  }
  const postHigh = usable.filter((r) => r.context === 'post_meal_2h' && r.value >= s.postMealMax);
  const linked = postHigh
    .map((r) => ({ r, m: linkedMeal(r, meals) }))
    .filter((x): x is { r: GlucoseReading; m: Meal } => !!x.m && mealProfile(x.m).lowFiberRefinedBase);
  if (linked.length >= 2) {
    out.push({
      ruleId: 'P-POST-01',
      kind: 'discuss_with_doctor',
      message: `On ${linked.length} occasions, a 2-hour post-meal reading at or above your target followed a meal with a refined-grain or sugary base and no vegetables, legumes or whole grains logged. This is an association in your own log, not a proven cause. Discuss it with your doctor or dietitian.`,
      refs: { readingIds: linked.map((x) => x.r.id), mealIds: linked.map((x) => x.m.id) },
    });
  } else if (linked.length === 1) {
    out.push({
      ruleId: 'P-POST-01',
      kind: 'observation',
      message: 'One post-meal reading at or above target followed a low-fibre meal with a refined-grain or sugary base. A single observation is not a pattern.',
      refs: { readingIds: [linked[0].r.id], mealIds: [linked[0].m.id] },
    });
  }
  const fastHigh = usable.filter((r) => r.context === 'fasting' && r.value > s.fastingMax);
  const fastDays = new Set(fastHigh.map((r) => r.time!.slice(0, 10)));
  if (fastDays.size >= 2) {
    out.push({
      ruleId: 'P-FAST-01',
      kind: 'discuss_with_doctor',
      message: `Fasting readings above your recorded target on ${fastDays.size} different days. Discuss this with your doctor.`,
      refs: { readingIds: fastHigh.map((r) => r.id) },
    });
  }
  return out;
}
