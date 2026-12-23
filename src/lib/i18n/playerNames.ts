interface Seat { readonly id: number | string; readonly name?: string | undefined }

/** Seat id -> display name. Unnamed seats are "Player N"; duplicate names get the seat number appended. */
export const displayNames = (ids: readonly string[], seats: readonly Seat[] | undefined): Record<string, string> => {
  const raw = ids.map((id) => {
    const typed = seats?.find((s) => String(s.id) === id)?.name?.trim();
    return [id, typed ? typed : `Player ${Number(id) + 1}`] as const;
  });
  const count = (name: string) => raw.filter(([, n]) => n === name).length;
  return Object.fromEntries(raw.map(([id, name]) => [id, count(name) > 1 ? `${name} (${Number(id) + 1})` : name]));
};
