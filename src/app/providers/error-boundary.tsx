import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getBasePath } from '@/shared/lib/paths';
import { Logo } from '@/shared/components/logo';
import { Button } from '@/shared/ui/button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/** Last line of defense for unexpected render errors. Never exposes raw stack traces to users. */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[dearly] Unhandled render error', error, info);
    this.setState({ message: error.message });
  }

  private reload = (): void => {
    window.location.assign(getBasePath());
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="paper-gradient flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
        <Logo />
        <p className="mt-10 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Something went wrong</p>
        <h1 className="mt-3 max-w-lg font-display text-4xl leading-tight text-foreground">
          We hit an unexpected snag.
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
          Your saved drafts are safe. Reload Dearly to pick up where you left off — if this keeps happening,
          check the browser console for details.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={this.reload}>Reload Dearly</Button>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Refresh this page
          </Button>
        </div>
      </div>
    );
  }
}
