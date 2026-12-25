import { useContext, useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { CHAT_MAX_LENGTH, cleanChatText, playChime, type ChatLine } from '@/lib';
import { Button } from '../controls/Button';
import { IconButton } from '../controls/IconButton';
import { EmoteButton } from '../emotes/EmoteButton';
import { ChatSlotContext } from './chatSlot';
import './chat.css';

type Channel = 'match' | 'global';

export interface ChatLabels {
  readonly title: string;
  readonly channel: Readonly<Record<Channel, string>>;
  readonly open: string;
  readonly close: string;
  readonly send: string;
  readonly placeholder: string;
  readonly empty: string;
  readonly unread: (n: number) => string;
}

export interface ChatFeed {
  readonly lines: readonly ChatLine[];
  /** Leading lines sent before this client arrived: shown, but never unread. */
  readonly old: number;
  /** How this client appears as a line's sender. */
  readonly me: string | null;
  /** False while the socket is (re)connecting: a message sent now would be lost. */
  readonly connected: boolean;
  readonly nameOf: (sender: string) => string;
  readonly onSend: (text: string) => void;
}

interface ChatBoxProps {
  /** Outside a match there is only the global feed; in one, the match feed shows first. */
  readonly feeds: { readonly match?: ChatFeed; readonly global: ChatFeed };
  readonly labels: ChatLabels;
}

const fromOthers = (feed: ChatFeed, since: number) => feed.lines.slice(Math.max(since, feed.old)).filter((l) => l.sender !== feed.me);

/** Text chat, with a switch between the table's chat and the global one. Its button sits in the game's header, or floats in the lobby. */
export const ChatBox = ({ feeds, labels }: ChatBoxProps) => {
  const slot = useContext(ChatSlotContext)?.element ?? null;

  const list = useRef<HTMLUListElement>(null);
  const heard = useRef<Record<Channel, number>>({ match: 0, global: 0 });

  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState<Channel>(feeds.match ? 'match' : 'global');
  const [draft, setDraft] = useState('');
  const [seen, setSeen] = useState<Record<Channel, number>>({ match: 0, global: 0 });

  const feed = feeds[channel] ?? feeds.global;
  const { lines, me, connected, nameOf } = feed;
  const incoming = fromOthers(feed, 0).length;
  const unread = open ? [] : fromOthers(feed, seen[channel]);
  const latest = unread.at(-1);

  // A chime for each new message from someone else on the shown channel (silent when sound is muted).
  useEffect(() => {
    if (incoming > heard.current[channel]) playChime();
    heard.current[channel] = incoming;
  }, [incoming, channel]);

  useEffect(() => {
    if (open && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [open, channel, lines.length]);

  const markSeen = () => setSeen({ ...seen, [channel]: lines.length });

  const close = () => { markSeen(); setOpen(false); };

  const switchTo = (next: Channel) => {
    markSeen();
    // Messages that came in while the other channel was shown must not chime now.
    const target = feeds[next];
    if (target) heard.current[next] = fromOthers(target, 0).length;
    setChannel(next);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = cleanChatText(draft);
    if (text === null || !connected) return;
    feed.onSend(text);
    setDraft('');
  };

  const bar = (
    <div className={slot ? 'ui-chat-docked' : 'ui-chat'}>
      <div role="status">
        {latest && <p className="ui-chat-preview"><strong>{nameOf(latest.sender)}</strong> {latest.text}</p>}
      </div>
      <div className="ui-chat-bar">
        <Button variant={latest ? 'primary' : 'secondary'} size={slot ? 'sm' : 'md'} className={latest ? 'ui-chat-lit' : ''}
          aria-label={latest ? `${labels.open}, ${labels.unread(unread.length)}` : labels.open} aria-expanded={open} onClick={() => { if (open) close(); else setOpen(true); }}>
          💬 {labels.open}
          {latest && <span className="ui-chat-badge">{unread.length}</span>}
        </Button>
        <EmoteButton />
      </div>
    </div>
  );

  const panel = (
    <section className="ui-chat ui-chat-panel" aria-label={labels.title} onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <header className="ui-chat-head">
        {feeds.match ? (
          <div className="ui-chat-switch" role="group" aria-label={labels.title}>
            {(['match', 'global'] as const).map((c) => {
              const waiting = c === channel ? 0 : fromOthers(feeds[c] ?? feeds.global, seen[c]).length;
              return (
                <Button key={c} size="sm" variant={c === channel ? 'primary' : 'secondary'} aria-pressed={c === channel}
                  onClick={() => { if (c !== channel) switchTo(c); }}>
                  {labels.channel[c]}
                  {waiting > 0 && <span className="ui-chat-badge" aria-label={labels.unread(waiting)}>{waiting}</span>}
                </Button>
              );
            })}
          </div>
        ) : <h2>{labels.channel.global}</h2>}
        <IconButton tone="plain" label={labels.close} onClick={close}>✕</IconButton>
      </header>
      <ul ref={list} className="ui-chat-list" role="log">
        {lines.length === 0 && <li className="ui-chat-empty">{labels.empty}</li>}
        {lines.map((l) => (
          <li key={l.id} className={l.sender === me ? 'ui-chat-mine' : ''}>
            <strong>{nameOf(l.sender)}</strong> {l.text}
          </li>
        ))}
      </ul>
      <form className="ui-chat-form" onSubmit={submit}>
        {channel === 'match' && <EmoteButton />}
        <input autoFocus value={draft} maxLength={CHAT_MAX_LENGTH} placeholder={labels.placeholder} aria-label={labels.placeholder}
          onChange={(e) => setDraft(e.target.value)} />
        <Button type="submit" variant="primary" disabled={!connected}>{labels.send}</Button>
      </form>
    </section>
  );

  if (!slot) return open ? panel : bar;
  return <>{createPortal(bar, slot)}{open && panel}</>;
};
