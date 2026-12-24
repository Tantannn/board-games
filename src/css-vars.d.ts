import 'react';

// Lets inline `style` objects carry CSS custom properties without a type assertion.
declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
