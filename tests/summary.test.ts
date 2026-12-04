import { buildSeed, DEFAULT_SETTINGS } from '../src/data/seed';
import { buildSummary } from '../src/logic/summary';
import { RULES } from '../src/logic/rules';
import type { AppState } from '../src/types';

const state: AppState = { version: 1, settings: DEFAULT_SETTINGS, ...buildSeed('2026-12-04'), footChecks: [], demo: true };

describe('Doctor summary', () => {
  const s = buildSummary(state, '2026-12-04');
  it('every finding traces to a known rule', () => {
    for (const f of s.allFindings) expect(RULES[f.ruleId], f.ruleId).toBeDefined();
  });
  it('every finding references data (reading, meal, check or date list)', () => {
    for (const f of s.allFindings.filter((x) => x.ruleId !== 'F-DAILY-01')) {
      const n = (f.refs.readingIds?.length ?? 0) + (f.refs.mealIds?.length ?? 0) + (f.refs.footCheckId ? 1 : 0);
      expect(n, f.ruleId).toBeGreaterThan(0);
    }
  });
  it('the untimed reading is listed (doctor sees raw value) and flagged as not interpreted', () => {
    expect(s.readings.map((r) => r.id)).toContain('g11');
    expect(s.questions.some((q) => q.ruleIds.includes('G-DATA-01'))).toBe(true);
  });
  it('missing foot checks are reported, not ignored', () => {
    expect(s.footFindings.some((f) => f.ruleId === 'F-DAILY-01')).toBe(true);
  });
  it('asks the doctor to confirm targets when defaults are used', () => {
    expect(s.questions.some((q) => /right targets for me/.test(q.text))).toBe(true);
  });
  it('every open question cites at least one rule', () => {
    for (const q of s.questions) expect(q.ruleIds.length).toBeGreaterThan(0);
  });
});
