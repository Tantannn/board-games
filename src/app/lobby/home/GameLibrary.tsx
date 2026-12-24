import { useState, type CSSProperties } from 'react';
import { CATALOG, type CatalogEntry } from '@/games';
import { Pressable } from '@/ui';
import { t } from '../../messages';
import { FILTERS, matchesFilter, type GameFilter } from './gameFilter';
import { GameIcon } from './GameIcon';
import { themeOf } from './gameTheme';

const FILTER_LABEL = {
  all: 'filterAll', '2': 'filter2', '3-5': 'filter35', '6+': 'filter6',
} as const satisfies Record<GameFilter, 'filterAll' | 'filter2' | 'filter35' | 'filter6'>;

interface GameLibraryProps {
  readonly selectedId: string;
  readonly onPick: (entry: CatalogEntry) => void;
}

export const GameLibrary = ({ selectedId, onPick }: GameLibraryProps) => {
  const [filter, setFilter] = useState<GameFilter>('all');

  const shown = CATALOG.filter((c) => matchesFilter(c, filter));

  return (
    <section aria-labelledby="lb-library-title">
      <div className="lb-library-head">
        <div className="lb-heading-group">
          <h1 id="lb-library-title" className="lb-heading">{t('chooseGame')}</h1>
          <span className="lb-count">{shown.length}</span>
        </div>
        <div className="lb-filters" role="group" aria-label={t('filterLabel')}>
          {FILTERS.map((f) => (
            <Pressable key={f} className="lb-filter" aria-pressed={f === filter} onClick={() => setFilter(f)}>
              {t(FILTER_LABEL[f])}
            </Pressable>
          ))}
        </div>
      </div>
      <div className="lb-grid" role="group" aria-label={t('game')}>
        {shown.map((c) => {
          const theme = themeOf(c.id);
          const style: CSSProperties = { '--card-accent': theme.accent, '--card-tint': theme.tint };
          return (
            <Pressable key={c.id} className="lb-card" style={style} aria-pressed={c.id === selectedId} onClick={() => onPick(c)}>
              <span className="lb-card-icon"><GameIcon id={c.id} /></span>
              <span className="lb-card-text">
                <strong className="lb-card-title">{c.title}</strong>
                <span className="lb-card-genre">{t(theme.genre)}</span>
              </span>
              <span className="lb-card-meta">{t('playerRange', { min: c.minPlayers, max: c.maxPlayers })}</span>
            </Pressable>
          );
        })}
      </div>
    </section>
  );
};
