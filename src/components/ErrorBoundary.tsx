import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#1a1c18] text-[#f4e285] p-8">
          <h1 className="text-2xl font-bold mb-4">Something went wrong.</h1>
          <pre className="bg-stone-900 p-4 rounded text-red-400 overflow-auto max-w-full">
            {this.state.error?.message}
            <br />
            {this.state.error?.stack}
          </pre>
          <button
            className="mt-4 px-4 py-2 bg-stone-700 hover:bg-stone-600 text-white rounded"
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
