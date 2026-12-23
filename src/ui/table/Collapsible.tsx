import type { ReactNode } from 'react';

interface CollapsibleProps {
  readonly title: ReactNode;
  readonly defaultOpen?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}

/** A table panel whose body folds away under its title (native <details>: keyboard and screen readers work). */
export const Collapsible = ({ title, defaultOpen = true, className = '', children }: CollapsibleProps) => (
  <details className={`tb-panel tb-collapse ${className}`.trim()} open={defaultOpen}>
    <summary className="tb-collapse-head"><h3>{title}</h3></summary>
    {children}
  </details>
);
