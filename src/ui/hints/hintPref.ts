import { log } from '@/lib';

const STORE_KEY = 'hints-hidden';
let shown = ((): boolean => {
  try {
    return localStorage.getItem(STORE_KEY) !== '1';
  } catch {
    return true;
  }
})();
const listeners = new Set<() => void>();

export const areHintsShown = (): boolean => shown;

export const setHintsShown = (value: boolean): void => {
  shown = value;
  try {
    localStorage.setItem(STORE_KEY, value ? '0' : '1');
  } catch (e) {
    log.error('Could not save hint setting', e);
  }
  listeners.forEach((fn) => fn());
};

/** For useSyncExternalStore. */
export const subscribeHints = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};
