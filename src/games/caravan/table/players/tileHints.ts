import {
  canTakeWithBroker, CRAFT_IDS, CRAFT_POINTS, LANDMARK_IDS, LANDMARK_SET_POINTS, LANDMARK_VARIETY_POINTS, tileKind, type SetbackId, type TileId,
} from '../../constants';
import { signed } from '@/lib';
import { t } from '../../messages';
import { countKind, extremes } from '../../scoring/scoringLogic';

type Tableaus = Readonly<Record<string, readonly TileId[]>>;

const distinct = (tiles: readonly TileId[], ids: readonly TileId[]): number => ids.filter((i) => tiles.includes(i)).length;

const patronStatus = (pts: number, n: number, best: number, need: number, others: readonly number[]): string => {
  if (pts > 0) return t('tip.patron.lead', { n });
  if (pts < 0) return t('tip.patron.behind', { n, max: best, need: Math.max(1, Math.min(...others) - n + 1) });
  return t('tip.patron.mid', { n, max: best, need });
};

const setNoteOf = (n: number, setNext: number | undefined): string => {
  if (n >= 5) return t('tip.landmark.setMax');
  if (setNext === undefined) return t('tip.landmark.setNeed');
  return t('tip.landmark.setNext', { pts: signed(setNext) });
};

const patronHint = (me: string, tableaus: Tableaus): string[] => {
  const counts = Object.fromEntries(Object.entries(tableaus).map(([id, tiles]) => [id, countKind(tiles, 'patron')]));
  const n = counts[me] ?? 0;
  const others = Object.entries(counts).filter(([id]) => id !== me).map(([, c]) => c);
  const best = Math.max(n, ...others);
  const pts = extremes(counts, 5, -2)[me] ?? 0;
  const need = best - n + 1;
  const status = patronStatus(pts, n, best, need, others);
  return [t('tip.patron.1'), status];
};

const craftHint = (tiles: readonly TileId[]): string[] => {
  const d = distinct(tiles, CRAFT_IDS);
  const now = CRAFT_POINTS[d] ?? 0;
  const goal = CRAFT_POINTS.findIndex((p, i) => i > d && p > now);
  return [
    t('tip.craft.1'),
    t('tip.craft.now', { d, pts: signed(now) }),
    goal < 0 ? t('tip.craft.max') : t('tip.craft.next', { more: goal - d, pts: signed(CRAFT_POINTS[goal] ?? 0) }),
    t('tip.craft.dupe'),
  ];
};

const landmarkHint = (id: TileId, tiles: readonly TileId[]): string[] => {
  const d = distinct(tiles, LANDMARK_IDS);
  const n = tiles.filter((x) => x === id).length;
  const varietyNow = LANDMARK_VARIETY_POINTS[d] ?? 0;
  const varietyNext = LANDMARK_VARIETY_POINTS[d + 1];
  const setNow = LANDMARK_SET_POINTS[n] ?? 0;
  const setNext = LANDMARK_SET_POINTS[n + 1];
  const setNote = setNoteOf(n, setNext);
  return [
    t('tip.landmark.1'),
    t('tip.landmark.variety', {
      d, pts: signed(varietyNow),
      next: varietyNext === undefined ? t('tip.landmark.varietyMax') : t('tip.landmark.varietyNext', { pts: signed(varietyNext) }),
    }),
    t('tip.landmark.set', { n, pts: signed(setNow), next: setNote }),
  ];
};

export const marketHint = (id: TileId, me: string, tableaus: Tableaus): string[] => {
  if (tileKind(id) === 'setback') return [t('tip.setback.1'), t(`tip.setback.${id as SetbackId}`), t('tip.setback.2')];
  const own = (tableaus[me] ?? []).filter((x) => x === id).length;
  return [
    t('tip.market.own', { n: own }),
    canTakeWithBroker(id) ? t('tip.market.brokerOk') : t('tip.market.brokerNo'),
    ...tileHint(id, me, tableaus),
  ];
};

/** Plain-language lines: when this tile scores, what it is worth now, and what to do next. */
export const tileHint = (id: TileId, me: string, tableaus: Tableaus): string[] => {
  const mine = tableaus[me] ?? [];
  const n = mine.filter((x) => x === id).length;
  switch (tileKind(id)) {
    case 'broker': return [t('tip.broker.1', { pts: 2 * n }), t('tip.broker.2')];
    case 'patron': return patronHint(me, tableaus);
    case 'camel': {
      const routes = countKind(mine, 'route');
      return [t('tip.camel.1', { pts: n }), t('tip.camel.2', { routes })];
    }
    case 'route': {
      const pts = countKind(mine, 'route');
      return [t('tip.route.1'), countKind(mine, 'camel') > 0 ? t('tip.route.on', { pts }) : t('tip.route.off', { pts })];
    }
    case 'gold': return [t('tip.gold', { pts: 3 * n })];
    case 'craft': return craftHint(mine);
    case 'landmark': return landmarkHint(id, mine);
    default: return [];
  }
};
