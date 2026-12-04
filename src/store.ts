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

// ---------- Simulated patient <-> doctor connection ----------
// Both views read/write one shared channel in this browser's storage; the 'storage' event keeps
// two open tabs in sync live. Production would use an authorised tele-expertise platform instead.
import { EMPTY_CHANNEL, type Channel } from './logic/sharing';

const CHANNEL_KEY = 'glucofoot.channel.v1';

export function loadChannel(): Channel {
  try {
    const raw = localStorage.getItem(CHANNEL_KEY);
    if (raw) return { ...EMPTY_CHANNEL, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return EMPTY_CHANNEL;
}

export function useChannel(): [Channel, (fn: (c: Channel) => Channel) => void] {
  const [channel, setChannel] = useState<Channel>(loadChannel);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === CHANNEL_KEY) setChannel(loadChannel()); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  const update = (fn: (c: Channel) => Channel) =>
    setChannel((c) => {
      const next = fn(c);
      try {
        localStorage.setItem(CHANNEL_KEY, JSON.stringify(next));
      } catch {
        alert('Storage is full on this device.');
      }
      return next;
    });
  return [channel, update];
}

export function resetChannel() {
  localStorage.removeItem(CHANNEL_KEY);
}
