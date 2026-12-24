import { useState } from 'react';

const KEY = 'previews';

const read = (): boolean => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
};

/** Whether the lobby shows each game's preview picture; remembered across visits. */
export const usePreviews = (): readonly [boolean, (on: boolean) => void] => {
  const [on, setOn] = useState(read);

  const set = (next: boolean) => {
    setOn(next);
    try {
      localStorage.setItem(KEY, next ? 'on' : 'off');
    } catch {
      // storage blocked: the choice lasts until the page closes
    }
  };

  return [on, set];
};
