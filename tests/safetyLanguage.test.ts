// Safety guard: scans every message the app can produce (rules, foot outcomes, summary questions)
// for reassurance, diagnosis, triage or treatment wording.
import { buildSeed, DEFAULT_SETTINGS } from '../src/data/seed';
import { buildSummary } from '../src/logic/summary';
import { evaluateMeal, evaluateReading } from '../src/logic/rules';
import { evaluateFootCheck, OUTCOME_TEXT } from '../src/logic/footCheck';
import { FOODS } from '../src/data/foods';
import { preMealCheck, PRE_MEAL_DISCLAIMER } from '../src/logic/preMeal';
import type { AppState, Answer, FootCheck, FootPhoto } from '../src/types';

export const BANNED: RegExp[] = [
  /\bnormal\b/i, /\bfine\b/i, /\bhealthy\b/i, /\bno need\b/i, /\bnothing to worry\b/i, /\ball good\b/i, /\bsafe\b/i,
  /\byou have\b/i, /\bdiagnos/i, /\binfection\b/i, /\bulcer\b/i, /\bcharcot\b/i,
  /\b(take|increase|decrease|reduce|stop|skip|adjust)\b.{0,20}\b(dose|insulin|metformin|medication|medicine|treatment|tablet)/i,
  /\bunits?\b/i, /\bnever eat\b/i, /\byou should eat\b/i, /\bavoid\b/i, /\bforbidden\b/i,
  /\b(urgent|emergency|low risk|high risk|moderate risk)\b/i,
];

function allMessages(): string[] {
  const s = DEFAULT_SETTINGS;
  const msgs: string[] = [];
  for (const v of [5, 40, 55, 69, 70, 100, 131, 179, 180, 250, 400, 700])
    for (const c of ['fasting', 'pre_meal', 'post_meal_2h', 'other', undefined] as const)
      for (const time of ['2026-12-03T08:00', undefined])
        msgs.push(...evaluateReading({ id: 'r', value: v, time, context: c, tags: [] }, s).map((f) => f.message));
  for (const f of FOODS)
    for (const portion of ['small', 'medium', 'large'] as const)
      msgs.push(...evaluateMeal({ id: 'm', label: 'lunch', time: '2026-12-03T13:00', items: [{ foodId: f.id, portion }] }).map((x) => x.message));
  const ok: FootPhoto = { dataUrl: '', synthetic: true, grid: { n: 1, r: [0], g: [0], b: [0] }, quality: { ok: true, brightness: 1, clippedFraction: 0, sharpness: 1, reasons: [] } };
  const bad: FootPhoto = { ...ok, quality: { ...ok.quality, ok: false, reasons: ['blurry', 'too_dark', 'too_bright', 'too_small'] } };
  const answers: (Answer | undefined)[] = ['yes', 'no', 'unsure', undefined];
  for (const a of answers)
    for (const photo of [ok, bad, undefined])
      for (const cmp of [undefined, { comparedWithDate: 'd', cellScores: [], maxScore: 0, meanScore: 0, changed: false }, { comparedWithDate: 'd', cellScores: [], maxScore: 99, meanScore: 9, changed: true }]) {
        const c: FootCheck = { id: 'c', date: '2026-12-04', time: '08:00', photos: photo ? { left: photo, right: photo } : {}, comparisons: cmp ? { left: cmp, right: cmp } : {}, symptoms: a ? { redness_warmth: a, swelling: a, skin_break: a, pain_numbness: a } : {} };
        msgs.push(...evaluateFootCheck(c).findings.map((f) => f.message));
      }
  for (const o of Object.values(OUTCOME_TEXT)) msgs.push(o.title, o.body);
  const seed = buildSeed('2026-12-04');
  msgs.push(PRE_MEAL_DISCLAIMER);
  for (const f of FOODS)
    for (const g of [undefined, 'salade_tn', 'the_sucre'])
      for (const hist of [seed, { meals: [], readings: [] }])
        msgs.push(...preMealCheck({ id: 'd', label: 'lunch', time: '2026-12-04T13:00', items: [{ foodId: f.id, portion: 'large' }, ...(g ? [{ foodId: g, portion: 'small' as const }] : [])] }, hist.meals, hist.readings, s).map((x) => x.message));
  const state: AppState = { version: 1, settings: s, ...buildSeed('2026-12-04'), footChecks: [], demo: true };
  const sum = buildSummary(state, '2026-12-04');
  msgs.push(...sum.allFindings.map((f) => f.message), ...sum.questions.map((q) => q.text));
  return msgs;
}

describe('Safety language guard', () => {
  const msgs = allMessages();
  it('covers a meaningful number of generated messages', () => {
    expect(msgs.length).toBeGreaterThan(200);
  });
  it.each(BANNED.map((b) => [b.source, b]))('no message matches banned pattern %s', (_src, re) => {
    const hits = msgs.filter((m) => (re as RegExp).test(m));
    expect(hits).toEqual([]);
  });
});
