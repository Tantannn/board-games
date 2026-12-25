import { useState } from 'react';
import { cleanPlayerName, PLAYER_NAME_MAX } from '@/lib';
import { Button, LocaleToggle } from '@/ui';
import { t } from '../../messages';
import '../lobby.css';
import '../theme.css';
import '../room/room.css';

interface NamePromptProps {
  /** Empty the first time; the current name when changing it. */
  readonly initial: string;
  readonly onSave: (name: string) => void;
}

/** Asked once per browser, before anything else. */
export const NamePrompt = ({ initial, onSave }: NamePromptProps) => {
  const [text, setText] = useState(initial);

  const name = cleanPlayerName(text);

  return (
    <div className="lb-root rm-root">
      <main className="rm-panel rm-name-panel">
        <form className="rm-field" onSubmit={(e) => { e.preventDefault(); if (name) onSave(name); }}>
          <label htmlFor="player-name" className="rm-label">{t('yourName')}</label>
          <input id="player-name" className="rm-name" value={text} maxLength={PLAYER_NAME_MAX} autoComplete="nickname"
            required autoFocus aria-describedby="player-name-hint" placeholder={t('namePlaceholder')}
            onChange={(e) => setText(e.target.value)} />
          <p id="player-name-hint" className="lobby-muted">{t('nameHint')}</p>
          <Button type="submit" variant="primary" size="lg" disabled={name === null}>{t('nameSave')}</Button>
        </form>
        <LocaleToggle label={t('language')} />
      </main>
    </div>
  );
};
