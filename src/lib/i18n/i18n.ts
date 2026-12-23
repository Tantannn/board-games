import { getLocale, type Locale } from './locale';

export type Messages = Readonly<Record<string, string>>;
type Vars = Readonly<Record<string, string | number>>;

/**
 * Typed lookup over one message catalog; `{name}` placeholders filled from vars.
 * `others` holds the other languages: each must define every key of `en`
 * (enforce with `satisfies Record<keyof typeof en, string>`); a missing key falls back to English.
 */
export const createT = <M extends Messages>(en: M, others: Partial<Record<Exclude<Locale, 'en'>, Partial<Record<keyof M, string>>>> = {}) => {
  const locale = getLocale();
  const catalog: Partial<Record<keyof M, string>> = locale === 'en' ? en : others[locale] ?? en;
  return (key: keyof M & string, vars: Vars = {}): string =>
    String(catalog[key] ?? en[key]).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in vars ? String(vars[name]) : match);
};
