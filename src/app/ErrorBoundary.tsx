import { Component, type ErrorInfo, type ReactNode } from 'react';
import { log } from '@/lib';
import { t } from './messages';
import { Button } from '@/ui';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
}

interface ErrorBoundaryState {
  readonly error: Error | null;
}

// Class required: React has no hook for error boundaries.
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    log.error('UI crashed', error, info.componentStack);
  }

  override render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <main className="app-root">
        <section className="app-panel" role="alert">
          <h2>{t('crashTitle')}</h2>
          <p>{this.state.error.message}</p>
          <Button variant="primary" onClick={() => window.location.reload()}>
            {t('reload')}
          </Button>
        </section>
      </main>
    );
  }
}
