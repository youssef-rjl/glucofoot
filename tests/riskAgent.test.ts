import { assessRisk, signalsToSend } from '../src/logic/riskAgent';
import { pushAlert, EMPTY_CHANNEL, sentSignalKeys, doctorVisibleItems } from '../src/logic/sharing';
import { DEFAULT_SETTINGS } from '../src/data/seed';
import type { AppState, FootCheck } from '../src/types';

const base: AppState = { version: 1, settings: DEFAULT_SETTINGS, readings: [], meals: [], footChecks: [], demo: false };
const fc = (sym: FootCheck['symptoms'], changed = false): FootCheck => ({ id: 'c1', date: '2026-12-04', time: '08:00', photos: {}, comparisons: changed ? { left: { comparedWithDate: 'd', cellScores: [], maxScore: 90, meanScore: 2, changed: true } } : {}, symptoms: sym });
const no = { redness_warmth: 'no', swelling: 'no', skin_break: 'no', pain_numbness: 'no' } as const;

describe('Risk agent', () => {
  it('severe low glucose => high', () => {
    const a = assessRisk({ ...base, readings: [{ id: 'r', value: 48, time: '2026-12-04T10:00', context: 'pre_meal', tags: [] }] }, '2026-12-04');
    expect(a.level).toBe('high');
  });
  it('very high glucose => high, 260 => moderate', () => {
    expect(assessRisk({ ...base, readings: [{ id: 'r', value: 320, time: '2026-12-04T10:00', context: 'other', tags: [] }] }, '2026-12-04').level).toBe('high');
    expect(assessRisk({ ...base, readings: [{ id: 'r', value: 260, time: '2026-12-04T10:00', context: 'other', tags: [] }] }, '2026-12-04').level).toBe('moderate');
  });
  it('untimed reading is ignored', () => {
    expect(assessRisk({ ...base, readings: [{ id: 'r', value: 40, tags: [] }] }, '2026-12-04').level).toBe('low');
  });
  it('skin break + redness => high; photo change alone => moderate', () => {
    expect(assessRisk({ ...base, footChecks: [fc({ ...no, skin_break: 'yes', redness_warmth: 'yes' })] }, '2026-12-04').level).toBe('high');
    expect(assessRisk({ ...base, footChecks: [fc({ ...no }, true)] }, '2026-12-04').level).toBe('moderate');
  });
  it('all clear => low, nothing to send', () => {
    const a = assessRisk({ ...base, footChecks: [fc({ ...no })] }, '2026-12-04');
    expect(signalsToSend(a, new Set())).toEqual([]);
  });
  it('sends once: the same signal is not sent twice; alerts reach the doctor without consent', () => {
    const state = { ...base, footChecks: [fc({ ...no, skin_break: 'yes' })] };
    const a = assessRisk(state, '2026-12-04');
    const toSend = signalsToSend(a, new Set());
    expect(toSend).toHaveLength(1);
    const c = pushAlert(EMPTY_CHANNEL, { id: 'x', type: 'alert', sentAt: 't', patient: 'P', status: 'sent', replies: [], alert: { level: 'high', signals: toSend } });
    expect(signalsToSend(assessRisk(state, '2026-12-04'), sentSignalKeys(c))).toEqual([]);
    expect(doctorVisibleItems(c)).toHaveLength(1);
  });
});
