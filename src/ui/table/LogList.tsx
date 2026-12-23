export interface LogListItem {
  readonly key: number;
  /** Player id (drives the colour) and display name, when the line is about someone. */
  readonly who: { readonly id: string; readonly name: string } | null;
  readonly text: string;
  readonly head: boolean;
}

export const LogList = ({ title, items }: { readonly title: string; readonly items: readonly LogListItem[] }) => (
  <section className="tb-panel">
    <h3>{title}</h3>
    <ul className="tb-log">
      {items.map(({ key, who, text, head }) => (
        <li key={key} className={head ? 'tb-log-head' : ''}>
          {who && <strong className={`tb-who tb-p${who.id}`}>{who.name} </strong>}
          {text}
        </li>
      ))}
    </ul>
  </section>
);
