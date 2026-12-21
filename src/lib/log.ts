// One place for logging; wire error monitoring (e.g. Sentry) into `error` later.
// No PII, tokens or full payloads in messages.
export const log = {
  info: (...args: readonly unknown[]): void => {
    if (import.meta.env?.PROD) return;
    console.info(...args);
  },
  error: (...args: readonly unknown[]): void => {
    console.error(...args);
  },
};
