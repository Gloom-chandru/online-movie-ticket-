import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[NOVA Streams ErrorBoundary]', error, info);
  }

  handleResetAndReload = (): void => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && (key.startsWith('cinebook_') || key.startsWith('novastreams_'))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] px-4 text-[var(--text-heading)]">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-cinematic">
            <p className="text-[13px] font-semibold uppercase tracking-[0.2em] text-[var(--primary)]">
              NOVA Streams Recovery
            </p>
            <h1 className="font-heading mt-2 text-2xl font-bold text-[var(--text-heading)]">
              Unable to render session
            </h1>
            <p className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[13px] text-[var(--text-muted)]">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-[var(--primary)] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[var(--primary-hover)]"
            >
              Reset Cached Data & Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
