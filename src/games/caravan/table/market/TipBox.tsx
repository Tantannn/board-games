import { useState } from 'react';
import { t } from '../../messages';
import { IconButton } from '@/ui';

interface TipBoxProps {
  readonly title?: string | undefined;
  readonly lines?: readonly string[] | undefined;
}

// Fixed minimum height while open so a description never pushes the rows below; collapses to one line.
export const TipBox = ({ title, lines }: TipBoxProps) => {
  const [open, setOpen] = useState(true);

  return (
    <div className={`cv-tip ${open ? '' : 'cv-tip-closed'}`} role="status">
      <div className="cv-tip-head">
        <strong>{open && title !== undefined ? title : t('tip.label')}</strong>
        <IconButton tone="plain" label={open ? t('tip.hide') : t('tip.show')} aria-expanded={open}
          onClick={() => setOpen((cur) => !cur)}>
          {open ? '▾' : '▸'}
        </IconButton>
      </div>
      {open && (title === undefined ? (
        <span className="cv-muted">{t('tip.default')}</span>
      ) : (
        <ul>{(lines ?? []).map((line) => <li key={line}>{line}</li>)}</ul>
      ))}
    </div>
  );
};
