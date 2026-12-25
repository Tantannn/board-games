import { Button, CardZoom, Pressable } from '@/ui';
import { cardArt } from '../../assets';
import { CARD_IDS, CLASSIC_COUNTS, FULL_COUNTS, VALUES, type CardId, type Edition } from '../../constants';
import { nameOf, t } from '../../messages';
import type { SealedMoves } from '../../types';
import type { PlayChoice } from './usePlayChoice';

interface PlayBarProps {
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: SealedMoves;
  readonly choice: PlayChoice;
  readonly edition: Edition;
}

/** Only cards that exist in this edition's deck: naming any other is a guaranteed miss. */
const guessable = (edition: Edition): readonly CardId[] => {
  const counts = edition === 'classic' ? CLASSIC_COUNTS : FULL_COUNTS;
  return CARD_IDS.filter((c) => c !== 'guard' && counts[c] > 0);
};

/** Slim strip under the ribbon (hint + play). Opponents are picked on their pods; the Guard's guess floats as a popover. */
export const PlayBar = ({ me, names, moves, choice, edition }: PlayBarProps) => {
  const { card, target, guess, isPrince, choosing, noOne, ready, forced } = choice;
  if (!choice.mine) return null;
  if (card === null) return forced ? <p className="sl-note">{t('turn.forced')}</p> : null;

  const askTarget = choosing && !noOne && target === null;
  const askGuess = card === 'guard' && !noOne && target !== null;
  const hint = askTarget ? t(isPrince ? 'pick.targetSelf' : 'pick.target') : '';
  const noOneNote = noOne ? t(isPrince ? 'pick.selfOnly' : 'pick.none') : '';

  return (
    <>
      <div className="sl-playbar">
        {(hint !== '' || noOneNote !== '') && <span className={`sl-hint ${askTarget ? 'sl-hint-glow' : ''}`}>{hint || noOneNote}</span>}
        {isPrince && !noOne && (
          <Button data-hint="target" variant={target === me ? 'primary' : 'secondary'} aria-pressed={target === me} onClick={() => choice.toggleTarget(me)}>
            {t('you')}
          </Button>
        )}
        {target !== null && !askGuess && <span className="sl-hint">{t('targetIs', { name: names[target] ?? target })}</span>}
        <Button variant="primary" data-hint="play" disabled={!ready} onClick={() => choice.play(moves)}>{t('pick.play', { card: nameOf('card', card) })}</Button>
        <Button onClick={choice.reset}>{t('pick.cancel')}</Button>
      </div>
      {askGuess && (
        <section className="sl-popover" aria-label={t('accuse', { name: names[target] ?? target })}>
          <div className="sl-popover-head">
            <h2 className="sl-popover-title">{t('accuse', { name: names[target] ?? target })}</h2>
            <Pressable className="sl-target-pill" onClick={() => choice.setTarget(null)}>{t('changeTarget')}</Pressable>
          </div>
          <div className="sl-suspects" data-hint="guess">
            {guessable(edition).map((c) => {
              const art = cardArt(c);
              return (
                <span key={c} className={`sl-suspect-wrap sl-c-${c}`}>
                  <Pressable className={`sl-suspect sl-c-${c} ${guess === c ? 'sl-suspect-on' : ''}`} aria-pressed={guess === c} title={t(`card.${c}.rule`)} onClick={() => choice.toggleGuess(c)}>
                    <span className="sl-suspect-rank">{VALUES[edition][c]}</span>
                    <span className="sl-suspect-name">{nameOf('card', c)}</span>
                  </Pressable>
                  {art !== null && (
                    <CardZoom src={art} name={nameOf('card', c)} caption={t(`card.${c}.rule`)} labels={{ enlarge: t('enlargeCard'), close: t('close') }} />
                  )}
                </span>
              );
            })}
          </div>
          <div className="sl-popover-foot">
            <span className="sl-hint">{t('pick.guess')}</span>
            <div className="sl-popover-actions">
              <Button onClick={choice.reset}>{t('pick.cancel')}</Button>
              <Button variant="primary" data-hint="play" disabled={!ready} onClick={() => choice.play(moves)}>{t('pick.play', { card: nameOf('card', card) })}</Button>
            </div>
          </div>
        </section>
      )}
    </>
  );
};
