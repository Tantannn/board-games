import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DIE_KINDS } from '../constants';
import { startTurn } from '../flow/turn';
import { t } from '../messages';
import { addShips } from '../rules/mapLogic';
import { BattleForm } from '../table/battle/BattleForm';
import { SpareTokens } from '../table/play/SpareTokens';
import { RulesBody } from '../table/status/RulesBody';
import { facesText } from '../table/status/describeDice';
import type { EmbergateMoves } from '../types';
import { toView } from '../view';
import { blankGame, PLANET, player, setTokens } from './helpers';

const names = { '0': 'Ann', '1': 'Bo', '2': 'Cy' };
const moves = {} as EmbergateMoves;

describe('embergate panels', () => {
  it('the rules explain Strikes and list every die face', () => {
    const html = renderToStaticMarkup(<RulesBody />);
    expect(html).toContain(t('rules.battle.h'));
    for (const kind of DIE_KINDS) {
      expect(facesText(kind).split(' / ')).toHaveLength(6);
      expect(html).toContain(facesText(kind));
    }
  });

  it('the Strike form asks for the choice a ransacked Clamor card needs', () => {
    const form = (card: string) => {
      const G = blankGame();
      addShips(G, PLANET, '0', 1, false);
      addShips(G, PLANET, '1', 1, false);
      G.court.row[0] = { card, agents: ['1'] };
      startTurn(G, '0', 'lead', 'warfare', 3);
      return renderToStaticMarkup(<BattleForm G={toView(G, '0')} me="0" names={names} picked={[PLANET]} run={() => undefined} />);
    };
    expect(form('BC26')).toContain(t('fCluster'));
    expect(form('BC01')).not.toContain(t('fCluster'));
  });

  it('offers a discard order only when a gain might not fit', () => {
    const G = blankGame();
    startTurn(G, '0', 'lead', 'steward', 3);
    const html = () => renderToStaticMarkup(<SpareTokens G={toView(G, '0')} me="0" gains={1} moves={moves} />);
    setTokens(G, player(G, '0'), { alloy: 1 });
    expect(html()).toBe('');
    setTokens(G, player(G, '0'), { alloy: 4 });
    expect(html()).toContain(t('fSpare'));
  });
});
