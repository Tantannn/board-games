import { assertNever } from '@/lib';
import { RESOURCE_IDS } from '../../constants';
import { t } from '../../messages';
import type { CardEffect, Cost, StageEffect, Tallied } from '../../types';

export const costText = (cost: Cost): string => {
  const parts = [
    ...RESOURCE_IDS.flatMap((r) => (cost.resources[r] ? [`${cost.resources[r]} ${t(`resource.${r}`)}`] : [])),
    ...(cost.credits > 0 ? [t('costCredits', { n: cost.credits })] : []),
  ];
  return parts.length > 0 ? parts.join(' + ') : t('free');
};

const tallyWhat = (what: readonly Tallied[]): string =>
  what.map((w) => (w === 'stage' || w === 'attrition'
    ? t(`tally.${w}`)
    : t('tally.card', { color: t(`color.${w}`) }))).join(' / ');

const produceText = (effect: Extract<CardEffect, { kind: 'produce' }>, list: string): string => {
  if (effect.options.length === 4) return t('effect.wildRaw');
  if (effect.options.length === 3) return t('effect.wildRefined');
  return effect.amount > 1 ? t('effect.produceMany', { n: effect.amount, list }) : t('effect.produce', { list });
};

export const effectText = (effect: CardEffect): string => {
  switch (effect.kind) {
    case 'produce': {
      const list = effect.options.map((o) => t(`resource.${o}`)).join(' / ');
      const text = produceText(effect, list);
      return effect.tradeable ? text : `${text} ${t('effect.untradeable')}`;
    }
    case 'prestige': return t('effect.prestige', { n: effect.n });
    case 'credits': return t('effect.credits', { n: effect.n });
    case 'discount': {
      const sides = effect.sides.map((s) => t(s)).join(' & ');
      return t(effect.group === 'raw' ? 'effect.discountRaw' : 'effect.discountRefined', { sides });
    }
    case 'fleet': return t('effect.fleet', { n: effect.n });
    case 'research': return t('effect.research', { symbol: t(`symbol.${effect.symbol}`) });
    case 'tally': {
      const reward = [
        ...(effect.credits > 0 ? [t('costCredits', { n: effect.credits })] : []),
        ...(effect.prestige > 0 ? [t('effect.prestige', { n: effect.prestige })] : []),
      ].join(' + ');
      return t('effect.tally', { reward, what: tallyWhat(effect.count), scope: t(`tally.${effect.scope}`) });
    }
    default: return assertNever(effect);
  }
};

export const stageEffectText = (effect: StageEffect): string => [
  ...(effect.prestige ? [t('effect.prestige', { n: effect.prestige })] : []),
  ...(effect.fleet ? [t('effect.fleet', { n: effect.fleet })] : []),
  ...(effect.credits ? [t('effect.credits', { n: effect.credits })] : []),
  ...(effect.wild === 'raw' ? [t('effect.wildRaw')] : []),
  ...(effect.wild === 'refined' ? [t('effect.wildRefined')] : []),
  ...(effect.wild === 'research' ? [t('stage.wildResearch')] : []),
  ...(effect.freePerEpoch ? [t('stage.freePerEpoch')] : []),
  ...(effect.rawDiscount ? [t('stage.rawDiscount')] : []),
  ...(effect.seventh ? [t('stage.seventh')] : []),
  ...(effect.revive ? [t('stage.revive')] : []),
  ...(effect.copyPurple ? [t('stage.copyPurple')] : []),
].join('; ');
