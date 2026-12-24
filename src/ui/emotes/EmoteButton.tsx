import { useContext, useEffect, useRef, useState } from 'react';
import { IconButton } from '../controls/IconButton';
import { Pressable } from '../controls/Pressable';
import { EMOTES, EmoteContext } from './emoteContext';

const SHOW_MS = 4000;

/** Opens a small palette of reactions; renders nothing outside a room. */
export const EmoteButton = () => {
  const info = useContext(EmoteContext);

  const root = useRef<HTMLSpanElement>(null);

  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  if (!info) return null;

  return (
    <span ref={root} className="ui-emote">
      <IconButton label={info.openLabel} aria-expanded={open} disabled={!info.connected} onClick={() => setOpen(!open)}>😀</IconButton>
      {open && (
        <span className="ui-emote-palette" role="group" aria-label={info.openLabel} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } }}>
          {EMOTES.map((e) => (
            <Pressable key={e} className="ui-emote-opt" aria-label={e} onClick={() => { info.send(e); setOpen(false); }}>{e}</Pressable>
          ))}
        </span>
      )}
    </span>
  );
};

/** Echo of my own reactions (others show beside their names); mount once per table. */
export const EmoteToasts = () => {
  const info = useContext(EmoteContext);

  const stamps = useRef(new Map<string, number>());

  const [now, setNow] = useState(() => Date.now());

  const events = info?.events ?? [];
  for (const e of events) if (!stamps.current.has(e.id)) stamps.current.set(e.id, Date.now());

  useEffect(() => {
    if (events.length === 0) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [events.length]);

  if (!info) return null;
  const live = events.filter((e) => e.sender === info.me && now - (stamps.current.get(e.id) ?? 0) < SHOW_MS).slice(-4);
  if (live.length === 0) return null;

  return (
    <div className="ui-emote-toasts" role="status" aria-live="polite">
      {live.map((e) => (
        <span key={e.id} className="ui-emote-toast">
          <span className="ui-emote-big ui-emote-move" data-emote={e.emote} aria-hidden="true">{e.emote}</span>
          <span className="ui-sr-only">{e.emote}</span>
        </span>
      ))}
    </div>
  );
};
