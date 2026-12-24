import { nameOf, t } from '../../messages';
import type { LogEvent } from '../../types';

export interface LogLine { readonly who: string | null; readonly text: string }

/** Turns a stored event (ids only) into text; ids are translated here, never stored. */
export const describeLog = (e: LogEvent, names: Readonly<Record<string, string>>): LogLine => {
  const who = (id: string): string => names[id] ?? id;
  const card = (id: string): string => nameOf('card', id);
  switch (e.kind) {
    case 'round': return { who: null, text: `${t('log.round', { n: e.round })} ${t('log.first', { name: who(e.first) })}` };
    case 'play':
      if (e.target !== null && e.guess !== null) {
        return { who: e.player, text: t('log.playGuess', { card: card(e.card), target: who(e.target), guess: card(e.guess) }) };
      }
      return e.target === null
        ? { who: e.player, text: t('log.play', { card: card(e.card) }) }
        : { who: e.player, text: t('log.playTarget', { card: card(e.card), target: who(e.target) }) };
    case 'noEffect': return { who: null, text: t('log.noEffect', { card: card(e.card) }) };
    case 'guardHit': return { who: null, text: t('log.guardHit', { name: who(e.target), guess: card(e.guess) }) };
    case 'guardMiss': return { who: null, text: t('log.guardMiss', { name: who(e.target), guess: card(e.guess) }) };
    case 'peek': return { who: e.player, text: t('log.peek', { target: who(e.target) }) };
    case 'baron': return {
      who: e.player,
      text: t('log.baron', {
        target: who(e.target),
        loser: e.loser === null ? t('log.baronTie') : t('log.baronLoser', { name: who(e.loser) }),
      }),
    };
    case 'protected': return { who: e.player, text: t('log.protected') };
    case 'prince': return { who: null, text: t('log.prince', { target: who(e.target), discarded: card(e.discarded) }) };
    case 'swap': return { who: e.player, text: t('log.swap', { target: who(e.target) }) };
    case 'chancellor': return { who: e.player, text: t('log.chancellor') };
    case 'out': return { who: e.player, text: t('log.out', { card: card(e.card) }) };
    case 'token': return { who: e.player, text: t(e.why === 'round' ? 'log.tokenRound' : 'log.tokenSpy') };
    case 'showdown': return { who: null, text: t('log.showdown') };
    case 'win': return { who: e.player, text: t('log.win') };
  }
};
