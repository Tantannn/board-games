export type Messages = Readonly<Record<string, string>>;
type Vars = Readonly<Record<string, string | number>>;

// Typed lookup over one message catalog; `{name}` placeholders filled from vars.
// Add locales by passing the catalog for the active locale (same keys).
export const createT = <M extends Messages>(messages: M) =>
  (key: keyof M & string, vars: Vars = {}): string =>
    String(messages[key]).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in vars ? String(vars[name]) : match);
