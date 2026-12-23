import { useEffect, useRef } from 'react';

/** Runs `action` each time `condition` turns true, including on first render. */
export const useWhen = (condition: boolean, action: () => void): void => {
  const latest = useRef(action);

  useEffect(() => {
    latest.current = action;
  }, [action]);
  useEffect(() => {
    if (condition) latest.current();
  }, [condition]);
};
