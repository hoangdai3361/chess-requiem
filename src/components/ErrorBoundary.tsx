import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
    let friendly = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed && typeof parsed.error === 'string') {
        friendly = `Online service error (${parsed.operationType ?? 'sync'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, errorMessage: friendly };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Chess Requiem ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#302e2b] p-6 text-[#e7e5e2]">
          <div className="w-full max-w-md rounded-[8px] border border-white/10 bg-[#262421] p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h1 className="text-base font-extrabold text-white">Something went wrong</h1>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#b8b5b0]">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-chess-green mt-5 flex w-full items-center justify-center gap-2 rounded-[6px] py-2.5 text-sm font-extrabold"
            >
              <RotateCcw className="h-4 w-4" />
              Reload Chess Requiem
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
