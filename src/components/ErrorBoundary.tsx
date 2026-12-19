import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {hasError: true, message: error.message || 'An unexpected error occurred.'};
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F3F4F6] p-6 text-[#263247]">
          <div className="w-full max-w-lg rounded-xl border border-rose-200 bg-white p-6 shadow-sm">
            <h1 className="font-display text-lg font-bold text-[#142440]">
              Application Error
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Something went wrong while communicating with Smart Gate Pass services.
            </p>
            <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-[#F3F4F6] p-3 font-mono text-xs text-rose-800">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#142440] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
