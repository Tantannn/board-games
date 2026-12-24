import { EDITIONS } from '../constants';
import { t } from '../messages';
import { parseEdition } from '../rules/deckLogic';

interface EditionFormProps {
  readonly value: unknown;
  readonly onChange: (setupData: unknown) => void;
}

export const DEFAULT_SETUP = { edition: 'full' };

// Room option: which deck the table plays with.
export const EditionForm = ({ value, onChange }: EditionFormProps) => {
  const current = parseEdition(value, 2);
  return (
    <fieldset>
      <legend>{t('setup.edition')}</legend>
      {EDITIONS.map((e) => (
        <label key={e} className="sl-edition">
          <input type="radio" name="sl-edition" checked={current === e} onChange={() => onChange({ edition: e })} />
          {t(`setup.${e}`)}
        </label>
      ))}
      <p className="tb-muted">{t('setup.classicNote')}</p>
    </fieldset>
  );
};
