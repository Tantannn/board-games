import { useEffect, useRef, useState, type FormEvent } from 'react';
import { playChime } from '@/lib';
import { Button } from '../controls/Button';
import { IconButton } from '../controls/IconButton';
import { EmoteButton } from '../emotes/EmoteButton';
import { CHAT_MAX_LENGTH, cleanChatText, type ChatLine } from './chatLogic';
import './chat.css';

export interface ChatLabels {
  readonly title: string;
  readonly open: string;
  readonly close: string;
  readonly send: string;
  readonly placeholder: string;
  readonly empty: string;
  readonly unread: (n: number) => string;
}

interface ChatBoxProps {
  readonly lines: readonly ChatLine[];
  /** This client's seat id. */
  readonly me: string | null;
  /** False while the socket is (re)connecting: a message sent now would be lost. */
  readonly connected: boolean;
  readonly nameOf: (sender: string) => string;
  readonly onSend: (text: string) => void;
  readonly labels: ChatLabels;
}

/** Floating text chat for the table. */
export const ChatBox = ({ lines, me, connected, nameOf, onSend, labels }: ChatBoxProps) => {
  const list = useRef<HTMLUListElement>(null);
  const heard = useRef(0);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [seen, setSeen] = useState(0);

  const unread = open ? 0 : lines.slice(seen).filter((l) => l.sender !== me).length;
  const incoming = lines.filter((l) => l.sender !== me);
  const latest = unread > 0 ? incoming.at(-1) : undefined;

  // A chime for each new message from someone else (silent when sound is muted).
  useEffect(() => {
    if (incoming.length > heard.current) playChime();
    heard.current = incoming.length;
  }, [incoming.length]);

  useEffect(() => {
    if (open && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [open, lines.length]);

  const close = () => { setSeen(lines.length); setOpen(false); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = cleanChatText(draft);
    if (text === null || !connected) return;
    onSend(text);
    setDraft('');
  };

  if (!open) {
    return (
      <div className="ui-chat">
        <div role="status">
          {latest && <p className="ui-chat-preview"><strong>{nameOf(latest.sender)}</strong> {latest.text}</p>}
        </div>
        <div className="ui-chat-bar">
          <Button variant={unread > 0 ? 'primary' : 'secondary'} className={unread > 0 ? 'ui-chat-lit' : ''} onClick={() => setOpen(true)}>
            💬 {labels.open}
            {unread > 0 && <span className="ui-chat-badge" aria-label={labels.unread(unread)}>{unread}</span>}
          </Button>
          <EmoteButton />
        </div>
      </div>
    );
  }

  return (
    <section className="ui-chat ui-chat-panel" aria-label={labels.title} onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <header className="ui-chat-head">
        <h2>{labels.title}</h2>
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
        <EmoteButton />
        <input autoFocus value={draft} maxLength={CHAT_MAX_LENGTH} placeholder={labels.placeholder} aria-label={labels.placeholder}
          onChange={(e) => setDraft(e.target.value)} />
        <Button type="submit" variant="primary" disabled={!connected}>{labels.send}</Button>
      </form>
    </section>
  );
};
