// Builds the doctor-ready summary. Pure function: same data in, same summary out.
import type { AppState, Finding, FootCheck, GlucoseReading, Meal } from '../types';
import { evaluateMeal, evaluatePatterns, evaluateReading } from './rules';
import { evaluateFootCheck, type FootOutcome } from './footCheck';
import { addDays } from '../data/seed';

export interface Summary {
  from: string;
  to: string;
  readings: GlucoseReading[];
  meals: Meal[];
  readingFindings: Finding[];
  mealFindings: Finding[];
  patternFindings: Finding[];
  foot: { check: FootCheck; outcome: FootOutcome; findings: Finding[] }[];
  daysWithoutFootCheck: string[];
  footFindings: Finding[];
  questions: { text: string; ruleIds: string[] }[];
  allFindings: Finding[];
}

const inRange = (time: string | undefined, from: string, to: string) => !!time && time.slice(0, 10) >= from && time.slice(0, 10) <= to;

export function buildSummary(state: AppState, to: string, days = 7): Summary {
  const from = addDays(to, -(days - 1));
  // Untimed entries are always listed (they are the incomplete cases the doctor must see).
  const readings = state.readings.filter((r) => !r.time || inRange(r.time, from, to)).sort((a, b) => (a.time ?? '9').localeCompare(b.time ?? '9'));
  const meals = state.meals.filter((m) => !m.time || inRange(m.time, from, to)).sort((a, b) => (a.time ?? '9').localeCompare(b.time ?? '9'));
  const readingFindings = readings.flatMap((r) => evaluateReading(r, state.settings));
  const mealFindings = meals.flatMap(evaluateMeal);
  const patternFindings = evaluatePatterns(readings, meals, state.settings);

  const checks = state.footChecks.filter((c) => c.date >= from && c.date <= to).sort((a, b) => a.date.localeCompare(b.date));
  const foot = checks.map((check) => ({ check, ...evaluateFootCheck(check) }));
  const checkedDays = new Set(checks.map((c) => c.date));
  const firstDataDay = [...state.readings.map((r) => r.time?.slice(0, 10)), ...state.footChecks.map((c) => c.date)].filter((d): d is string => !!d).sort()[0] ?? to;
  const daysWithoutFootCheck: string[] = [];
  for (let d = from > firstDataDay ? from : firstDataDay; d <= to; d = addDays(d, 1)) if (!checkedDays.has(d)) daysWithoutFootCheck.push(d);
  const footFindings: Finding[] = foot.flatMap((f) => f.findings);
  if (daysWithoutFootCheck.length > 0) {
    footFindings.push({ ruleId: 'F-DAILY-01', kind: 'uncertain', message: `No foot check recorded on ${daysWithoutFootCheck.length} day(s): ${daysWithoutFootCheck.join(', ')}. Nothing can be said about those days.`, refs: {} });
  }

  const questions: Summary['questions'] = [];
  const by = (id: string, list: Finding[]) => list.filter((f) => f.ruleId === id);
  const lows = by('G-LOW-01', readingFindings);
  if (lows.length) questions.push({ text: `${lows.length} reading(s) below 70 mg/dL. Can we review them and my plan for low readings?`, ruleIds: ['G-LOW-01'] });
  for (const p of patternFindings.filter((f) => f.kind === 'discuss_with_doctor')) {
    if (p.ruleId === 'P-POST-01') questions.push({ text: `Post-meal readings above target followed low-fibre meals with a refined or sugary base (${p.refs.readingIds?.length} times). Which meal changes make sense for me?`, ruleIds: ['P-POST-01'] });
    if (p.ruleId === 'P-FAST-01') questions.push({ text: 'My fasting readings were above target on several days. What should we review?', ruleIds: ['P-FAST-01'] });
  }
  const excluded = readingFindings.filter((f) => f.kind === 'excluded');
  if (excluded.length) questions.push({ text: `${excluded.length} reading(s) could not be interpreted (missing time/context or implausible value). Please look at them as raw values.`, ruleIds: [...new Set(excluded.map((f) => f.ruleId))] });
  for (const f of foot) {
    if (f.outcome === 'show_doctor') questions.push({ text: `Foot check of ${f.check.date}: something was reported or detected. Can you examine my feet?`, ruleIds: f.findings.filter((x) => x.kind === 'show_doctor').map((x) => x.ruleId) });
    if (f.outcome === 'uncertain') questions.push({ text: `Foot check of ${f.check.date} was incomplete or the photo was unusable. Can you examine my feet?`, ruleIds: f.findings.filter((x) => x.kind === 'uncertain').map((x) => x.ruleId) });
  }
  if (daysWithoutFootCheck.length) questions.push({ text: `I missed the daily foot check on ${daysWithoutFootCheck.length} day(s).`, ruleIds: ['F-DAILY-01'] });
  if (state.settings.targetSource === 'ada_default') questions.push({ text: 'The app uses the general ADA glucose targets. What are the right targets for me?', ruleIds: ['G-FAST-01', 'G-POST-01'] });

  return {
    from, to, readings, meals, readingFindings, mealFindings, patternFindings, foot, daysWithoutFootCheck, footFindings, questions,
    allFindings: [...readingFindings, ...mealFindings, ...patternFindings, ...footFindings],
  };
}
