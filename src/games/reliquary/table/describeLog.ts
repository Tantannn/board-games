import { assertNever } from '@/lib';
import { CARDS } from '../rules/cards';
import { t } from '../messages';
import type { LogEvent } from '../types';

export interface LogLine { readonly who: string | null; readonly text: string }

const line = (who: string | null, text: string): LogLine => ({ who, text });
const cardNames = (cards: readonly number[]): string => cards.map((c) => CARDS[c]?.name ?? '').join(' + ');

export const describeLog = (e: LogEvent, names: Readonly<Record<string, string>>): LogLine => {
  switch (e.kind) {
    case 'conclave': return line(null, t('log.conclave', { n: e.n }));
    case 'play': return line(e.player, t('log.play', { card: cardNames([e.card]) }));
    case 'pair': return line(e.player, t('log.pair', { card: cardNames([e.card]) }));
    case 'price': return line(e.player, t('log.price', { n: e.amount }));
    case 'bid': return line(e.player, t('log.bid', { n: e.amount }));
    case 'pass': return line(e.player, t('log.pass'));
    case 'sealed': return line(e.player, t('log.sealed', { n: e.amount }));
    case 'sold': {
      const vars = { cards: cardNames(e.cards), n: e.price, name: names[e.seller] ?? e.seller };
      return line(e.player, t(e.player === e.seller ? 'log.soldSelf' : 'log.sold', vars));
    }
    case 'closed':
      return line(null, e.workshop ? t('log.closed', { workshop: t(`workshop.${e.workshop}`) }) : t('log.closedEmpty'));
    case 'ranked': return line(null, t('log.ranked', { workshop: t(`workshop.${e.workshop}`), n: e.tokens }));
    case 'payout': return line(e.player, t('log.payout', { n: e.amount }));
    default: return assertNever(e);
  }
};
