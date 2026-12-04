// Synthetic demo data (fictional patient). Built relative to a given "today" so the demo is current.
// Contains deliberate incomplete cases: a glucose reading with no time, a meal with no time.
import type { AppState, GlucoseReading, Meal, Settings } from '../types';

export const DEFAULT_SETTINGS: Settings = {
  pseudonym: 'Demo patient (synthetic), 58 y, T2D',
  fastingMin: 80,
  fastingMax: 130,
  postMealMax: 180,
  targetSource: 'ada_default',
};

export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T12:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export function buildSeed(today: string): Pick<AppState, 'readings' | 'meals'> {
  const d2 = addDays(today, -2);
  const d1 = addDays(today, -1);
  const t = (d: string, hm: string) => `${d}T${hm}`;
  const meals: Meal[] = [
    { id: 'm1', label: 'breakfast', time: t(d2, '07:30'), items: [{ foodId: 'khobz_white', portion: 'medium' }, { foodId: 'the_sucre', portion: 'medium' }, { foodId: 'olive_oil', portion: 'small' }] },
    { id: 'm2', label: 'lunch', time: t(d2, '13:00'), items: [{ foodId: 'couscous_white', portion: 'large' }, { foodId: 'chicken', portion: 'medium' }] },
    { id: 'm3', label: 'dinner', time: t(d2, '20:00'), items: [{ foodId: 'loubia', portion: 'medium' }, { foodId: 'khobz_chair', portion: 'small' }, { foodId: 'salade_tn', portion: 'medium' }] },
    { id: 'm4', label: 'breakfast', time: t(d1, '07:15'), items: [{ foodId: 'raib', portion: 'medium' }, { foodId: 'khobz_chair', portion: 'small' }, { foodId: 'olives', portion: 'small' }] },
    { id: 'm5', label: 'lunch', time: t(d1, '13:15'), items: [{ foodId: 'mloukhia', portion: 'medium' }, { foodId: 'khobz_white', portion: 'medium' }, { foodId: 'salade_tn', portion: 'small' }] },
    { id: 'm6', label: 'dinner', time: t(d1, '20:30'), items: [{ foodId: 'makrouna', portion: 'large' }, { foodId: 'soda_jus', portion: 'medium' }] },
    { id: 'm7', label: 'breakfast', time: t(today, '07:20'), items: [{ foodId: 'ojja', portion: 'medium' }, { foodId: 'tabouna', portion: 'small' }, { foodId: 'cafe_sans_sucre', portion: 'medium' }] },
    { id: 'm8', label: 'lunch', time: t(today, '12:45'), items: [{ foodId: 'couscous_barley', portion: 'medium' }, { foodId: 'fish', portion: 'medium' }, { foodId: 'mechouia', portion: 'medium' }] },
    { id: 'm9', label: 'snack', items: [{ foodId: 'dates', portion: 'small' }] },
  ];
  const readings: GlucoseReading[] = [
    { id: 'g1', value: 142, time: t(d2, '07:00'), context: 'fasting', tags: [] },
    { id: 'g2', value: 196, time: t(d2, '09:30'), context: 'post_meal_2h', tags: [], mealId: 'm1' },
    { id: 'g3', value: 205, time: t(d2, '15:00'), context: 'post_meal_2h', tags: ['stress'], mealId: 'm2' },
    { id: 'g4', value: 148, time: t(d2, '22:00'), context: 'post_meal_2h', tags: [], mealId: 'm3' },
    { id: 'g5', value: 138, time: t(d1, '06:50'), context: 'fasting', tags: [] },
    { id: 'g6', value: 156, time: t(d1, '09:15'), context: 'post_meal_2h', tags: [], mealId: 'm4' },
    { id: 'g7', value: 162, time: t(d1, '15:15'), context: 'post_meal_2h', tags: ['activity'], mealId: 'm5' },
    { id: 'g8', value: 214, time: t(d1, '22:30'), context: 'post_meal_2h', tags: [], mealId: 'm6' },
    { id: 'g9', value: 127, time: t(today, '07:00'), context: 'fasting', tags: [] },
    { id: 'g10', value: 151, time: t(today, '09:20'), context: 'post_meal_2h', tags: [], mealId: 'm7' },
    // Deliberate incomplete case: value entered without time (rule G-DATA-01).
    { id: 'g11', value: 168, context: 'post_meal_2h', tags: [] },
  ];
  return { readings, meals };
}
