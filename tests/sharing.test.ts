import { doctorVisibleItems, EMPTY_CHANNEL, grantConsent, markReviewed, reply, revokeConsent, share, summarySnapshot, type SharedItem } from '../src/logic/sharing';
import { buildSeed, DEFAULT_SETTINGS } from '../src/data/seed';

const item = (id: string, sentAt: string): SharedItem => ({ id, type: 'summary', sentAt, patient: 'P', status: 'sent', replies: [] });

describe('Patient -> doctor sharing (access control)', () => {
  it('sharing without consent is refused', () => {
    expect(() => share(EMPTY_CHANNEL, item('a', '2026-12-04T10:00'))).toThrow(/Consent/);
  });
  it('doctor sees nothing without consent', () => {
    expect(doctorVisibleItems({ consent: { granted: false }, items: [item('a', 'x')] })).toEqual([]);
  });
  it('doctor sees shared items after consent, ordered by date only', () => {
    let c = grantConsent(EMPTY_CHANNEL, '2026-12-04T09:00');
    c = share(c, item('a', '2026-12-04T10:00'));
    c = share(c, item('b', '2026-12-04T11:00'));
    expect(doctorVisibleItems(c).map((i) => i.id)).toEqual(['b', 'a']);
  });
  it('revoking consent removes everything shared', () => {
    let c = share(grantConsent(EMPTY_CHANNEL, 't'), item('a', 't'));
    c = revokeConsent(c);
    expect(c.items).toEqual([]);
    expect(doctorVisibleItems(c)).toEqual([]);
  });
  it('doctor can mark reviewed and reply; empty replies ignored', () => {
    let c = share(grantConsent(EMPTY_CHANNEL, 't'), item('a', 't'));
    c = markReviewed(c, 'a', 't2');
    c = reply(c, 'a', '  ', 't3');
    c = reply(c, 'a', 'Please come to clinic on Monday.', 't3');
    expect(c.items[0].status).toBe('reviewed');
    expect(c.items[0].replies).toHaveLength(1);
  });
  it('summary snapshot only contains the chosen period (plus untimed entries)', () => {
    const s = { version: 1 as const, settings: DEFAULT_SETTINGS, ...buildSeed('2026-12-04'), footChecks: [], demo: true };
    const snap = summarySnapshot(s, '2026-12-04', '2026-12-04');
    expect(snap.readings.map((r) => r.id).sort()).toEqual(['g10', 'g11', 'g9']);
  });
});
