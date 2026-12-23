import { useState } from 'react';
import { t } from '../../messages';
import { parseRoomCode, parseRoomGame } from './roomsLogic';
import { Button } from '@/ui';

interface JoinByCodeProps {
  /** `gameId` is set only when a pasted link names its game. */
  readonly onJoin: (matchID: string, gameId: string | null) => void;
}

/** Type a short room code, or paste a whole link. */
export const JoinByCode = ({ onJoin }: JoinByCodeProps) => {
  const [text, setText] = useState('');

  const code = parseRoomCode(text);

  return (
    <form className="lobby-field" onSubmit={(e) => { e.preventDefault(); if (code) onJoin(code, parseRoomGame(text)); }}>
      <label htmlFor="lobby-code">{t('joinByCode')}</label>
      <div className="lobby-row">
        <input id="lobby-code" className="lobby-input" value={text} placeholder={t('codePlaceholder')}
          autoComplete="off" onChange={(e) => setText(e.target.value)} />
        <Button type="submit" disabled={code === null}>{t('goToRoom')}</Button>
      </div>
    </form>
  );
};
