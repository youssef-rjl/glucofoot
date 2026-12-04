// GlucoFoot Risk Agent. Runs automatically after every change in the patient's data:
//   observe (readings, meals, foot checks) -> detect risk signals -> score -> act (alert the doctor).
// Each signal has a stable key, so the same event is never sent twice.
import type { AppState, FootCheck, GlucoseReading } from '../types';
import { isUsable } from './rules';
import { evaluateFootCheck } from './footCheck';
import { addDays } from '../data/seed';

export type RiskLevel = 'low' | 'moderate' | 'high';

export interface RiskSignal {
  key: string;
  level: RiskLevel;
  title: string;
  detail: string;
  date: string;
  footCheckId?: string;
  readingId?: string;
}

const LEVEL_RANK: Record<RiskLevel, number> = { low: 0, moderate: 1, high: 2 };
export const maxLevel = (ls: RiskLevel[]): RiskLevel => ls.reduce<RiskLevel>((a, b) => (LEVEL_RANK[b] > LEVEL_RANK[a] ? b : a), 'low');

function glucoseSignals(r: GlucoseReading): RiskSignal[] {
  if (!isUsable(r)) return [];
  const base = { date: r.time!.slice(0, 10), readingId: r.id };
  if (r.value < 54) return [{ ...base, key: `glu-l2-${r.id}`, level: 'high', title: `Severe low glucose: ${r.value} mg/dL`, detail: `Level 2 hypoglycemia (<54 mg/dL) at ${r.time!.replace('T', ' ')}.` }];
  if (r.value < 70) return [{ ...base, key: `glu-l1-${r.id}`, level: 'moderate', title: `Low glucose: ${r.value} mg/dL`, detail: `Below 70 mg/dL at ${r.time!.replace('T', ' ')}.` }];
  if (r.value > 300) return [{ ...base, key: `glu-vh-${r.id}`, level: 'high', title: `Very high glucose: ${r.value} mg/dL`, detail: `Above 300 mg/dL at ${r.time!.replace('T', ' ')}.` }];
  if (r.value > 250) return [{ ...base, key: `glu-h-${r.id}`, level: 'moderate', title: `High glucose: ${r.value} mg/dL`, detail: `Above 250 mg/dL at ${r.time!.replace('T', ' ')}.` }];
  return [];
}

function footSignals(c: FootCheck): RiskSignal[] {
  const out: RiskSignal[] = [];
  const s = c.symptoms;
  const base = { date: c.date, footCheckId: c.id };
  const changed = Object.values(c.comparisons).some((x) => x?.changed);
  const inflamed = s.redness_warmth === 'yes' || s.swelling === 'yes';
  if (s.skin_break === 'yes' && (inflamed || changed)) {
    out.push({ ...base, key: `foot-wound-inf-${c.id}`, level: 'high', title: 'Foot wound with redness/swelling or visual change', detail: 'Skin break reported together with ' + [inflamed && 'redness/warmth or swelling', changed && 'a visual change on the photo'].filter(Boolean).join(' and ') + '.' });
  } else if (s.skin_break === 'yes') {
    out.push({ ...base, key: `foot-wound-${c.id}`, level: 'high', title: 'Foot skin break / blister / fissure', detail: 'Reported in the daily foot check.' });
  } else if (inflamed && changed) {
    out.push({ ...base, key: `foot-inf-chg-${c.id}`, level: 'high', title: 'Redness/swelling with a visual change on the photo', detail: 'Symptom reported and the image comparison flagged a difference.' });
  } else if (inflamed) {
    out.push({ ...base, key: `foot-inf-${c.id}`, level: 'moderate', title: 'Foot redness, warmth or swelling', detail: 'Reported in the daily foot check.' });
  } else if (changed) {
    out.push({ ...base, key: `foot-chg-${c.id}`, level: 'moderate', title: 'Visual change on the foot photo', detail: 'The image comparison flagged a difference vs the previous check.' });
  }
  if (s.pain_numbness === 'yes') out.push({ ...base, key: `foot-neuro-${c.id}`, level: 'moderate', title: 'New pain, tingling or numbness in the foot', detail: 'Reported in the daily foot check.' });
  if (!out.length && evaluateFootCheck(c).outcome === 'uncertain') out.push({ ...base, key: `foot-unc-${c.id}`, level: 'low', title: 'Foot check incomplete or photo unusable', detail: 'The agent could not assess this check.' });
  return out;
}

function trendSignals(state: AppState, today: string): RiskSignal[] {
  const from = addDays(today, -6);
  const week = state.readings.filter((r) => isUsable(r) && r.time!.slice(0, 10) >= from && r.time!.slice(0, 10) <= today);
  const out: RiskSignal[] = [];
  const postHigh = week.filter((r) => r.context === 'post_meal_2h' && r.value >= state.settings.postMealMax);
  if (postHigh.length >= 3) out.push({ key: `trend-post-${today}`, level: postHigh.length >= 5 ? 'moderate' : 'low', date: today, title: `${postHigh.length} post-meal readings above target this week`, detail: postHigh.map((r) => `${r.value} (${r.time!.replace('T', ' ')})`).join(', ') });
  const fastDays = new Set(week.filter((r) => r.context === 'fasting' && r.value > state.settings.fastingMax).map((r) => r.time!.slice(0, 10)));
  if (fastDays.size >= 3) out.push({ key: `trend-fast-${today}`, level: 'moderate', date: today, title: `Fasting glucose above target on ${fastDays.size} days this week`, detail: [...fastDays].join(', ') });
  const missing: string[] = [];
  for (let d = addDays(today, -2); d <= today; d = addDays(d, 1)) if (!state.footChecks.some((c) => c.date === d)) missing.push(d);
  if (state.footChecks.length && missing.length >= 3) out.push({ key: `trend-nofoot-${today}`, level: 'low', date: today, title: 'No foot check for 3 days', detail: missing.join(', ') });
  return out;
}

export interface RiskAssessment { level: RiskLevel; signals: RiskSignal[] }

/** Current risk: signals from the last 3 days of events + 7-day trends. */
export function assessRisk(state: AppState, today: string): RiskAssessment {
  const recent = addDays(today, -2);
  const signals = [
    ...state.readings.filter((r) => r.time && r.time.slice(0, 10) >= recent).flatMap(glucoseSignals),
    ...state.footChecks.filter((c) => c.date >= recent).flatMap(footSignals),
    ...trendSignals(state, today),
  ].sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level]);
  return { level: maxLevel(signals.map((s) => s.level)), signals };
}

/** Signals the agent must send: moderate or high, not already sent. */
export function signalsToSend(a: RiskAssessment, alreadySent: Set<string>): RiskSignal[] {
  return a.signals.filter((s) => s.level !== 'low' && !alreadySent.has(s.key));
}

export const LEVEL_TEXT: Record<RiskLevel, string> = { low: 'Low', moderate: 'Moderate', high: 'High' };
