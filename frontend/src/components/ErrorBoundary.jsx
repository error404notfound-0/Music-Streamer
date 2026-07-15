import { Component } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import { Button } from './ui';

/**
 * Catches render-time crashes so a single broken component doesn't blank the
 * whole app. Must be a class — hooks have no error-boundary equivalent.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Swap in Sentry/LogRocket here in production.
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-base p-6 text-center">
        <div className="rounded-full bg-red-500/10 p-5">
          <FiAlertTriangle size={36} className="text-red-400" />
        </div>
        <h1 className="text-2xl font-bold">Something broke</h1>
        <p className="max-w-md text-sm text-muted">
          The page hit an unexpected error. Reloading usually fixes it.
        </p>

        {import.meta.env.DEV && (
          <pre className="max-w-xl overflow-auto rounded-lg bg-card p-4 text-left text-xs text-red-300">
            {error.message}
          </pre>
        )}

        <div className="flex gap-3">
          <Button onClick={() => window.location.reload()}>Reload</Button>
          <Button variant="ghost" onClick={() => { window.location.href = '/home'; }}>
            Go home
          </Button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
