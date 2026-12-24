import { FORCED_USURP_AT } from '../../constants';
import { isAlive } from '../../rules/ruleLogic';
import { t } from '../../messages';
import type { CrownMoves, CrownView } from '../../types';
import { ExchangePanel, LosePanel } from './ChoicePanel';
import { WindowPanel } from './WindowPanel';

interface ActionPanelProps {
  readonly G: CrownView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: CrownMoves;
}

const Waiting = ({ text }: { readonly text: string }) => <section className="cd-banner"><h2>{text}</h2></section>;

export const ActionPanel = ({ G, me, names, moves }: ActionPanelProps) => {
  const s = G.stage;
  const name = (id: string) => names[id] ?? id;
  const playing = G.nobles[me] !== undefined && isAlive(G, me);

  switch (s.kind) {
    case 'over': return null;
    case 'declare':
      if (s.actor === me && playing) {
        return (
          <section className="cd-banner cd-banner-me">
            <h2>{t('prompt.declare.title')}</h2>
            <p>{t(G.nobles[me]?.coins !== undefined && (G.nobles[me]?.coins ?? 0) >= FORCED_USURP_AT ? 'prompt.declare.forced' : 'prompt.declare.hint')}</p>
          </section>
        );
      }
      return <Waiting text={t('prompt.declare.wait', { name: name(s.actor) })} />;
    case 'challengeAction':
    case 'block':
    case 'challengeBlock':
      return <WindowPanel stage={s} me={playing ? me : ''} names={names} moves={moves} />;
    case 'lose':
      if (s.who === me) return <LosePanel G={G} me={me} moves={moves} />;
      return <Waiting text={t('lose.wait', { name: name(s.who) })} />;
    case 'exchange':
      if (s.actor === me) return <ExchangePanel G={G} me={me} moves={moves} stage={s} />;
      return <Waiting text={t('ex.wait', { name: name(s.actor) })} />;
  }
};
