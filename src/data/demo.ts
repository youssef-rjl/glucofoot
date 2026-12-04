// One-click synthetic demo: meals + readings for 3 days, and foot checks for the 2 previous days.
// Today's foot check is left empty so it can be done live (quality failure, then success).
import type { AppState, FootCheck } from '../types';
import { addDays, buildSeed, DEFAULT_SETTINGS } from './seed';
import { compareGrids } from '../logic/compare';
import { processImage, syntheticFoot } from '../logic/imageTools';

export function buildDemoState(today: string): AppState {
  const seed = buildSeed(today);
  const allNo = { redness_warmth: 'no', swelling: 'no', skin_break: 'no', pain_numbness: 'no' } as const;
  const shot = (s: number, mirror: boolean) => processImage(syntheticFoot('sharp', s, mirror), 300, 400, true);
  const d2 = addDays(today, -2);
  const d1 = addDays(today, -1);
  const c2: FootCheck = { id: 'fc1', date: d2, time: '08:10', photos: { left: shot(11, false), right: shot(12, true) }, comparisons: {}, symptoms: { ...allNo } };
  const p1 = { left: shot(21, false), right: shot(22, true) };
  const c1: FootCheck = {
    id: 'fc2', date: d1, time: '08:05', photos: p1, symptoms: { ...allNo },
    comparisons: { left: compareGrids(c2.photos.left!.grid, p1.left.grid, d2), right: compareGrids(c2.photos.right!.grid, p1.right.grid, d2) },
  };
  return { version: 1, settings: DEFAULT_SETTINGS, ...seed, footChecks: [c2, c1], demo: true };
}
