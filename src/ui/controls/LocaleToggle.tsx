import { getLocale, isLocale, LOCALES, setLocale, type Locale } from '@/lib';

const NAMES = { en: 'English', vi: 'Tiếng Việt' } as const satisfies Record<Locale, string>;

/** Language picker. Switching reloads the page (catalogs load once per module). */
export const LocaleToggle = ({ label = 'Language / Ngôn ngữ' }: { readonly label?: string }) => (
  <select
    className="ui-select ui-locale"
    aria-label={label}
    value={getLocale()}
    onChange={(e) => {
      if (isLocale(e.target.value)) setLocale(e.target.value);
    }}
  >
    {LOCALES.map((l) => <option key={l} value={l}>{NAMES[l]}</option>)}
  </select>
);
