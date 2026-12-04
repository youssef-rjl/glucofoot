// Evaluation of a daily foot check. Priority of outcomes: show_doctor > uncertain > baseline > no change.
// The tool never states that a foot is healthy and never grades urgency.
import type { Answer, FootCheck, FootSide, Finding, SymptomKey } from '../types';
import { QUALITY_REASON_TEXT } from './imageQuality';

export const SYMPTOMS: { key: SymptomKey; label: string }[] = [
  { key: 'redness_warmth', label: 'Redness or warmth on a part of the foot' },
  { key: 'swelling', label: 'Swelling' },
  { key: 'skin_break', label: 'Skin break, blister, cut, crack or fissure (also between the toes)' },
  { key: 'pain_numbness', label: 'New or changed pain, tingling or numbness' },
];

export const SIDES: FootSide[] = ['left', 'right'];
export const SIDE_LABEL: Record<FootSide, string> = { left: 'Left foot', right: 'Right foot' };

export type FootOutcome = 'show_doctor' | 'uncertain' | 'baseline' | 'no_change_detected';

export const OUTCOME_TEXT: Record<FootOutcome, { title: string; body: string }> = {
  show_doctor: {
    title: 'Show this to your doctor',
    body: 'Something was reported or detected today. This tool cannot judge how serious it is. Contact your doctor or care team and show them this check.',
  },
  uncertain: {
    title: 'Uncertain: please show your doctor',
    body: 'Today\'s check is incomplete or the photo could not be used, so the tool cannot compare anything. Retake the photo if you can; otherwise show your feet to your doctor.',
  },
  baseline: {
    title: 'Baseline saved',
    body: 'This is the first usable photo, so there is nothing to compare yet. No result is given. Keep checking daily and show your feet to your doctor at each visit.',
  },
  no_change_detected: {
    title: 'No change detected by this tool',
    body: 'This does not replace examination by a health professional. Keep your daily check and show your foot-check history to your doctor at your next visit.',
  },
};

export function evaluateFootCheck(check: FootCheck): { outcome: FootOutcome; findings: Finding[] } {
  const findings: Finding[] = [];
  const refs = { footCheckId: check.id, date: check.date };

  const yes = SYMPTOMS.filter((s) => check.symptoms[s.key] === 'yes');
  const unsureOrMissing = SYMPTOMS.filter((s) => check.symptoms[s.key] === undefined || check.symptoms[s.key] === ('unsure' as Answer));
  if (yes.length > 0) {
    findings.push({ ruleId: 'F-SYM-01', kind: 'show_doctor', message: `You reported: ${yes.map((s) => s.label.toLowerCase()).join('; ')}. Show this to your doctor. This tool cannot judge how serious it is.`, refs });
  }
  if (unsureOrMissing.length > 0) {
    findings.push({ ruleId: 'F-SYM-02', kind: 'uncertain', message: `Not answered or "not sure": ${unsureOrMissing.map((s) => s.label.toLowerCase()).join('; ')}. Uncertain: please show your doctor.`, refs });
  }

  let anyUsable = false;
  let anyCompared = false;
  for (const side of SIDES) {
    const photo = check.photos[side];
    if (!photo) {
      findings.push({ ruleId: 'F-PHOTO-01', kind: 'uncertain', message: `${SIDE_LABEL[side]}: no photo in today's check. Uncertain for this foot.`, refs });
      continue;
    }
    if (!photo.quality.ok) {
      findings.push({ ruleId: 'F-QC-01', kind: 'uncertain', message: `${SIDE_LABEL[side]}: photo not usable (${photo.quality.reasons.map((r) => QUALITY_REASON_TEXT[r]).join('; ')}). Retake it. If you cannot get a clear photo, show your feet to your doctor.`, refs });
      continue;
    }
    anyUsable = true;
    const cmp = check.comparisons[side];
    if (!cmp) {
      findings.push({ ruleId: 'F-CMP-02', kind: 'observation', message: `${SIDE_LABEL[side]}: first usable photo, saved as baseline. No comparison possible today.`, refs });
    } else if (cmp.changed) {
      anyCompared = true;
      findings.push({ ruleId: 'F-CMP-01', kind: 'show_doctor', message: `${SIDE_LABEL[side]}: visual difference detected compared with ${cmp.comparedWithDate} (highlighted areas). It may come from lighting or position, or from a real change. Show this to your doctor.`, refs });
    } else {
      anyCompared = true;
      findings.push({ ruleId: 'F-CMP-03', kind: 'observation', message: `${SIDE_LABEL[side]}: no change detected by this tool compared with ${cmp.comparedWithDate}. This does not replace examination.`, refs });
    }
  }

  const kinds = new Set(findings.map((f) => f.kind));
  let outcome: FootOutcome;
  if (kinds.has('show_doctor')) outcome = 'show_doctor';
  else if (kinds.has('uncertain') || !anyUsable) outcome = 'uncertain';
  else if (!anyCompared) outcome = 'baseline';
  else outcome = 'no_change_detected';
  return { outcome, findings };
}

/** Most recent earlier check with a usable photo for this side (used as comparison reference). */
export function previousUsablePhoto(checks: FootCheck[], beforeDate: string, side: FootSide) {
  return checks
    .filter((c) => c.date < beforeDate && c.photos[side]?.quality.ok)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
}
