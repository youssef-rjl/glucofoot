// Patient -> doctor sharing. The patient decides what to send; nothing is sent automatically and
// no urgency is computed. Without consent the doctor sees nothing; revoking consent removes everything.
import type { AppState, FootCheck } from '../types';
import type { RiskLevel, RiskSignal } from './riskAgent';

export interface Reply {
  at: string;
  text: string;
}

export interface SharedItem {
  id: string;
  type: 'foot_check' | 'summary' | 'alert';
  alert?: { level: RiskLevel; signals: RiskSignal[] };
  sentAt: string;
  patient: string;
  note?: string;
  footCheck?: FootCheck;
  snapshot?: AppState; // copy of the data for the summary period, frozen at sending time
  snapshotTo?: string;
  status: 'sent' | 'reviewed';
  reviewedAt?: string;
  replies: Reply[];
}

export interface Channel {
  consent: { granted: boolean; at?: string };
  items: SharedItem[];
}

export const EMPTY_CHANNEL: Channel = { consent: { granted: false }, items: [] };

export function grantConsent(c: Channel, at: string): Channel {
  return { ...c, consent: { granted: true, at } };
}

/** Revoking consent deletes every shared item: the doctor keeps no copy in this prototype. */
export function revokeConsent(_c: Channel): Channel {
  return { consent: { granted: false }, items: [] };
}

export function share(c: Channel, item: SharedItem): Channel {
  if (!c.consent.granted) throw new Error('Consent required before sharing');
  return { ...c, items: [...c.items, item] };
}

/** Agent alerts are always delivered; patient-sent items require consent. Newest first. */
export function doctorVisibleItems(c: Channel): SharedItem[] {
  return c.items.filter((i) => i.type === 'alert' || c.consent.granted).sort((a, b) => b.sentAt.localeCompare(a.sentAt));
}

/** Risk agent action: append one alert for the new signals (no consent check: auto-alert is on by design). */
export function pushAlert(c: Channel, item: SharedItem): Channel {
  return { ...c, items: [...c.items, item] };
}

export function sentSignalKeys(c: Channel): Set<string> {
  return new Set(c.items.flatMap((i) => i.alert?.signals.map((s) => s.key) ?? []));
}

export function markReviewed(c: Channel, id: string, at: string): Channel {
  return { ...c, items: c.items.map((i) => (i.id === id ? { ...i, status: 'reviewed', reviewedAt: at } : i)) };
}

export function reply(c: Channel, id: string, text: string, at: string): Channel {
  if (!text.trim()) return c;
  return { ...c, items: c.items.map((i) => (i.id === id ? { ...i, replies: [...i.replies, { at, text: text.trim() }] } : i)) };
}

/** Data copied into a shared summary: only the period, only what the summary needs. */
export function summarySnapshot(state: AppState, from: string, to: string): AppState {
  const inP = (t?: string) => !t || (t.slice(0, 10) >= from && t.slice(0, 10) <= to);
  return {
    ...state,
    readings: state.readings.filter((r) => inP(r.time)),
    meals: state.meals.filter((m) => inP(m.time)),
    footChecks: state.footChecks.filter((f) => f.date >= from && f.date <= to),
  };
}

export const NOT_EMERGENCY =
  'This is not an emergency service. Your doctor may not read this right away. If you are worried about your feet or your health, contact your doctor or emergency services directly.';

export const CONSENT_TEXT =
  'I agree that what I choose to send (a foot check or a summary) is shared with my treating doctor. Only items I send are shared. I can withdraw this consent at any time, which removes everything shared. (Tunisian law 2004-63 on personal data.)';
