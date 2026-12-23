import { BOARD_SIDES, parseSetup, type BoardSide } from './setupLogic';
import { t } from '../messages';

interface RoomOptionsFormProps {
  readonly value: unknown;
  readonly onChange: (setupData: unknown) => void;
}

// Room options: every player uses the same side of the Megastructure boards.
export const RoomOptionsForm = ({ value, onChange }: RoomOptionsFormProps) => {
  const { side } = parseSetup(value);
  return (
    <fieldset>
      <legend>{t('setup.side')}</legend>
      {BOARD_SIDES.map((s: BoardSide) => (
        <label key={s} className="sm-side-option">
          <input type="radio" name="sm-side" checked={side === s} onChange={() => onChange({ side: s })} />
          {t(`setup.${s}`)}
        </label>
      ))}
    </fieldset>
  );
};
