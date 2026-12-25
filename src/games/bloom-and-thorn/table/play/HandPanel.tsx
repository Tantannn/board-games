import { ConfirmBar, useMark } from '@/ui';
import { DISCS, type Disc } from '../../constants';
import { t } from '../../messages';
import { DiscChip } from '../discs/DiscChip';

interface HandPanelProps {
  readonly hand: readonly Disc[];
  /** Set while a stage lets the player pick a disc from their hand. */
  readonly onPick: ((kind: Disc) => void) | null;
}

export const HandPanel = ({ hand, onPick }: HandPanelProps) => {
  const { mark, toggle, clear } = useMark<Disc>();

  return (
  <section className={`bt-hand ${onPick ? 'bt-hand-on' : ''}`} data-tour="hand">
    <h3>{t('hand')}</h3>
    <div className="bt-hand-row" data-hint="hand">
      {DISCS.map((kind) => {
        const n = hand.filter((d) => d === kind).length;
        if (n === 0) return null;
        return (
          <span key={kind} className="bt-hand-group">
            <DiscChip kind={kind} up
              label={onPick ? t('pick', { disc: t(`disc.${kind}`) }) : undefined}
              marked={onPick !== null && mark === kind}
              {...(onPick ? { onClick: () => toggle(kind) } : {})} />
            <b>×{n}</b>
          </span>
        );
      })}
      {hand.length === 0 && <span className="bt-empty">{t('handEmpty')}</span>}
    </div>
    {onPick !== null && mark !== null && (
      <ConfirmBar text={t(`disc.${mark}`)} confirmLabel={t('markConfirm')} cancelLabel={t('markCancel')}
        onConfirm={() => { onPick(mark); clear(); }} onCancel={clear} />
    )}
  </section>
  );
};
