export const AVATAR_IDS = ['propeller', 'wings', 'stargazer', 'aviator', 'jetpack', 'captain', 'scout', 'stormcaller'] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

export const isAvatarId = (v: unknown): v is AvatarId => AVATAR_IDS.some((id) => id === v);

/** The avatar a seat chose when joining (stored as join `data`), or null. */
export const chosenAvatar = (data: unknown): AvatarId | null => {
  if (typeof data !== 'object' || data === null || !('avatar' in data)) return null;
  return isAvatarId(data.avatar) ? data.avatar : null;
};

export interface AvatarSeat { readonly id: number | string; readonly data?: unknown }

/** Avatars already picked by seats other than `exceptId`. */
export const takenAvatars = (seats: readonly AvatarSeat[], exceptId?: string): ReadonlySet<AvatarId> =>
  new Set(seats.filter((s) => String(s.id) !== exceptId).flatMap((s) => chosenAvatar(s.data) ?? []));

/** First avatar nobody has taken. */
export const firstFreeAvatar = (taken: ReadonlySet<AvatarId>): AvatarId =>
  AVATAR_IDS.find((id) => !taken.has(id)) ?? AVATAR_IDS[0];

/** True when a lower-numbered seat holds the same avatar as seat `me`: that seat keeps it, `me` must pick another. With all pawns taken (9+ seats) seats share, so nobody switches. */
export const lostAvatarTie = (seats: readonly AvatarSeat[], me: string): boolean => {
  const mine = chosenAvatar(seats.find((s) => String(s.id) === me)?.data);
  if (mine === null || takenAvatars(seats, me).size === AVATAR_IDS.length) return false;
  return seats.some((s) => Number(s.id) < Number(me) && chosenAvatar(s.data) === mine);
};

/** Seat id -> avatar. Seats that chose none get the next unused one, so every seat has a distinct pawn while there are 8 or fewer. */
export const seatAvatars = (ids: readonly string[], seats: readonly AvatarSeat[] | undefined): Record<string, AvatarId> => {
  const picked = new Map(ids.map((id) => [id, chosenAvatar(seats?.find((s) => String(s.id) === id)?.data)] as const));
  const used = new Set<AvatarId>([...picked.values()].flatMap((a) => a ?? []));
  const out: Record<string, AvatarId> = {};
  ids.forEach((id, i) => {
    const own = picked.get(id) ?? null;
    if (own !== null) {
      out[id] = own;
      return;
    }
    const free = firstFreeAvatar(used);
    used.add(free);
    out[id] = used.size > AVATAR_IDS.length ? (AVATAR_IDS[i % AVATAR_IDS.length] ?? free) : free;
  });
  return out;
};
