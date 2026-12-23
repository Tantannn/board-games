import type { SelectHTMLAttributes } from 'react';

export const Select = ({ className = '', ...rest }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={`ui-select ${className}`} {...rest} />
);
