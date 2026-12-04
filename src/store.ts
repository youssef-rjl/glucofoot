import { useEffect, useState } from 'react';
import type { AppState } from './types';
import { DEFAULT_SETTINGS } from './data/seed';

const KEY = 'glucofoot.v1';

export const EMPTY_STATE: AppState = { version: 1, settings: DEFAULT_SETTINGS, readings: [], meals: [], footChecks: [], demo: false };

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...EMPTY_STATE, ...JSON.parse(raw) };
  } catch {
    /* corrupted storage: start empty */
  }
  return EMPTY_STATE;
}

export function usePersistentState(): [AppState, (fn: (s: AppState) => AppState) => void] {
  const [state, setState] = useState<AppState>(loadState);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      alert('Storage is full on this device. Older photos may need to be removed.');
    }
  }, [state]);
  return [state, (fn) => setState((s) => fn(s))];
}

export const uid = () => Math.random().toString(36).slice(2, 10);
export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const nowLocal = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
