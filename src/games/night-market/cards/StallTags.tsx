import { t } from '../messages';
import { Pressable } from '@/ui';

interface StallTagsProps {
  readonly stalls: readonly number[];
  readonly onRemove?: ((stall: number) => void) | undefined;
  readonly emptyText: string;
}

export const StallTags = ({ stalls, onRemove, emptyText }: StallTagsProps) => {
  if (stalls.length === 0) return <p className="nm-muted">{emptyText}</p>;

  return (
    <ul className="nm-tags">
      {[...stalls].sort((a, b) => a - b).map((s) => (
        <li key={s}>
          {onRemove ? (
            <Pressable className="nm-tag" aria-label={t('removeStall', { n: s + 1 })} onClick={() => onRemove(s)}>
              #{s + 1} ×
            </Pressable>
          ) : (
            <span className="nm-tag">#{s + 1}</span>
          )}
        </li>
      ))}
    </ul>
  );
};
