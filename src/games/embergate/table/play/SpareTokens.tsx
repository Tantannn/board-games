import { Button } from '@/ui';
import { RES, type Res } from '../../constants';
import { t, nameOf } from '../../messages';
import { resCap } from '../../rules/helpers';
import { tokensOf } from '../../rules/mapLogic';
import type { EmbergateMoves, EmbergateView } from '../../types';

interface SpareTokensProps {
  readonly G: EmbergateView;
  readonly me: string;
  /** Shown only when this many new tokens would not all fit. */
  readonly gains: number;
  readonly moves: EmbergateMoves;
}

/** Which tokens to discard, in order, when a gain finds every slot full. None picked: the new token is lost instead. */
export const SpareTokens = ({ G, me, gains, moves }: SpareTokensProps) => {
  const p = G.p[me];
  if (!p || tokensOf(p) === 0 || resCap(G, me) - tokensOf(p) >= gains) return null;

  const toggle = (r: Res) => moves.spare(p.spare.includes(r) ? p.spare.filter((x) => x !== r) : [...p.spare, r]);

  return (
    <div className="eg-row" role="group" aria-label={t('fSpare')}>
      <span className="tb-muted">{t('fSpare')}</span>
      {RES.filter((r) => p.res[r] > 0 || p.spare.includes(r)).map((r) => {
        const at = p.spare.indexOf(r);
        return (
          <Button key={r} size="sm" variant={at >= 0 ? 'primary' : 'secondary'} aria-pressed={at >= 0} onClick={() => toggle(r)}>
            {at >= 0 ? `${at + 1}. ` : ''}{nameOf('res', r)}
          </Button>
        );
      })}
    </div>
  );
};
