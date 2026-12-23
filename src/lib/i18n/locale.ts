export const LOCALES = ['en', 'vi'] as const;
export type Locale = (typeof LOCALES)[number];

const KEY = 'locale';
export const isLocale = (x: unknown): x is Locale => LOCALES.some((l) => l === x);

const readSaved = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // storage blocked (private mode, sandbox)
  }
};

/** Saved choice, else the browser language, else English. Safe to call on the server (always 'en'). */
export const getLocale = (): Locale => {
  if (typeof window === 'undefined') return 'en';
  const saved = readSaved();
  if (isLocale(saved)) return saved;
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('vi') ? 'vi' : 'en';
};

/** Catalogs are picked when a module loads, so switching language reloads the page. */
export const setLocale = (locale: Locale): void => {
  try {
    localStorage.setItem(KEY, locale);
  } catch {
    // storage blocked: the page still reloads in the browser language
  }
  window.location.reload();
};
