import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary';
type Size = 'lg' | 'md' | 'sm';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  readonly variant?: Variant;
  readonly size?: Size;
  readonly type?: 'button' | 'submit';
}

// Colours live in the variant; className is for layout only.
export const Button = ({ variant = 'secondary', size = 'md', type = 'button', className = '', ...rest }: ButtonProps) => (
  <button type={type} className={`ui-btn ui-btn-${variant} ui-btn-${size} ${className}`} {...rest} />
);
