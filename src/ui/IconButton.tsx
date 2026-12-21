import type { ButtonHTMLAttributes } from 'react';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'aria-label'> {
  /** Required: an icon alone has no accessible name. */
  readonly label: string;
  readonly tone?: 'round' | 'plain';
}

export const IconButton = ({ label, tone = 'round', className = '', ...rest }: IconButtonProps) => (
  <button type="button" aria-label={label} title={label} className={`ui-icon-btn ui-icon-${tone} ${className}`} {...rest} />
);
