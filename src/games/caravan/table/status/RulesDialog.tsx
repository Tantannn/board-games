import { forwardRef, type ReactNode } from 'react';
import { CRAFT_IDS, LANDMARK_IDS, TILES, type TileId } from '../../constants';
import { t, tileName, type MessageKey } from '../../messages';
import { Button } from '@/ui';

const Icons = ({ ids }: { ids: readonly TileId[] }) => (
  <span className="cv-ico" role="img" aria-label={ids.map(tileName).join(', ')}>
    {ids.map((id) => TILES[id].icon).join('')}
  </span>
);
const Emoji = ({ glyph, label }: { glyph: string; label: string }) => (
  <span className="cv-ico" role="img" aria-label={label}>{glyph}</span>
);

const Section = ({ head, children }: { head: MessageKey; children: ReactNode }) => (
  <section>
    <h3>{t(head)}</h3>
    {children}
  </section>
);

const TURN = [
  { glyph: '🎴', name: 'rules.draw', text: 'rules.draw.d' },
  { glyph: '🛎️', name: 'rules.ring', text: 'rules.ring.d' },
  { glyph: '🤝', name: 'rules.broker', text: 'rules.broker.d' },
] as const satisfies readonly { glyph: string; name: MessageKey; text: MessageKey }[];

const FLOW = [
  { glyph: '🏷️', text: 'rules.step.bid' },
  { glyph: '🏆', text: 'rules.step.win' },
  { glyph: '🔄', text: 'rules.step.swap' },
  { glyph: '🌅', text: 'rules.step.next' },
] as const satisfies readonly { glyph: string; text: MessageKey }[];

const AUCTION_NOTES = ['rules.auction.order', 'rules.auction.none', 'rules.auction.after'] as const satisfies readonly MessageKey[];

const SETBACKS: readonly { id: TileId; hits: readonly TileId[]; note?: MessageKey }[] = [
  { id: 'rivalIntrigue', hits: ['patron', 'patron'] },
  { id: 'sandstorm', hits: ['camel', 'camel', 'route'], note: 'rules.sb.order' },
  { id: 'tremor', hits: ['minaret', 'pagoda'], note: 'rules.sb.any' },
  { id: 'banditRaid', hits: ['silk', 'spices'], note: 'rules.sb.any' },
];

const Kept = ({ keep }: { keep: boolean }) => (
  <span className="cv-badge">{keep ? `✅ ${t('rules.kept')}` : `🗑️ ${t('rules.gone')}`}</span>
);

const Row = ({ ids, pts, keep, note }: { ids: readonly TileId[]; pts: string; keep: boolean; note: string }) => (
  <tr>
    <td><Icons ids={ids} /></td>
    <td className="cv-rule-pts">{pts}</td>
    <td>{note}</td>
    <td><Kept keep={keep} /></td>
  </tr>
);

export const RulesDialog = forwardRef<HTMLDialogElement>((_, ref) => (
  <dialog ref={ref} className="ui-dialog cv-rules" aria-label={t('rules.title')}>
    <h2>{t('rules.title')}</h2>

    <Section head="rules.h.turn">
      <p className="cv-muted">{t('rules.first')}</p>
      <div className="cv-rule-cards">
        {TURN.map((c) => (
          <div key={c.name} className="cv-rule-card">
            <Emoji glyph={c.glyph} label={t(c.name)} />
            <strong>{t(c.name)}</strong>
            <p>{t(c.text)}</p>
          </div>
        ))}
      </div>
    </Section>

    <Section head="rules.h.auction">
      <div className="cv-flow">
        {FLOW.map((s, i) => (
          <span key={s.text} className="cv-flow">
            {i > 0 && <span className="cv-flow-arrow" aria-hidden="true">→</span>}
            <span className="cv-flow-step"><Emoji glyph={s.glyph} label="" />{t(s.text)}</span>
          </span>
        ))}
      </div>
      {AUCTION_NOTES.map((key) => <p key={key} className="cv-muted">{t(key)}</p>)}
    </Section>

    <Section head="rules.h.setback">
      <table className="cv-rule-table">
        <tbody>
          {SETBACKS.map((s) => (
            <tr key={s.id}>
              <td><Icons ids={[s.id]} /> <span aria-hidden="true">→</span> <Icons ids={s.hits} /></td>
              <td>{tileName(s.id)}</td>
              <td>{s.note ? t(s.note) : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>

    <Section head="rules.h.season">
      <p className="cv-muted">{t('rules.end')}</p>
      <table className="cv-rule-table">
        <tbody>
          <Row ids={['broker']} pts="+2" keep={false} note={t('rules.n.broker')} />
          <Row ids={['patron']} pts="+5 / −2" keep note={t('rules.n.patron')} />
          <Row ids={['camel']} pts="+1" keep={false} note={t('rules.n.camel')} />
          <Row ids={['route']} pts="+1" keep note={t('rules.n.route')} />
          <Row ids={['gold']} pts="+3" keep={false} note={t('rules.n.gold')} />
          <Row ids={CRAFT_IDS} pts="−5 … +15" keep={false} note={t('rules.n.craft')} />
        </tbody>
      </table>
      <p className="cv-muted">{t('rules.legend')}</p>
      <p className="cv-muted">{t('rules.floor')}</p>
    </Section>

    <Section head="rules.h.final">
      <table className="cv-rule-table">
        <tbody>
          <tr>
            <td><Icons ids={LANDMARK_IDS} /></td>
            <td>{t('rules.variety')}</td>
            <td className="cv-rule-pts">{t('rules.landmarkPts')}</td>
          </tr>
          <tr>
            <td><Icons ids={['minaret', 'minaret', 'minaret']} /></td>
            <td>{t('rules.sets')}</td>
            <td className="cv-rule-pts">+5 · +10 · +15</td>
          </tr>
          <tr>
            <td><Emoji glyph="🏷️" label={t('mySeals')} /></td>
            <td>{t('rules.seals')}</td>
            <td className="cv-rule-pts">+5 / −5</td>
          </tr>
        </tbody>
      </table>
    </Section>

    <Section head="rules.h.win">
      <p><Emoji glyph="🏆" label="" /> {t('rules.win')}</p>
    </Section>

    <form method="dialog" className="ui-dialog-actions">
      <Button type="submit" variant="primary">{t('close')}</Button>
    </form>
  </dialog>
));
RulesDialog.displayName = 'RulesDialog';
