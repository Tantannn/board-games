// One place for logging; wire error monitoring (e.g. Sentry) into `error` later.
// No PII, tokens or full payloads in messages.

// Vite types claim import.meta.env always exists; under Node (server) it is undefined.
const IS_PROD = (import.meta as { env?: { PROD?: boolean } }).env?.PROD === true;

export const log = {
  info: (...args: readonly unknown[]): void => {
    if (IS_PROD) return;
    console.info(...args);
  },
  error: (...args: readonly unknown[]): void => {
    console.error(...args);
  },
};
