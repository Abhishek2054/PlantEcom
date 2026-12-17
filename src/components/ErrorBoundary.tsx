import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F8F6] text-[#141413] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E4E4E0] rounded-xl p-8">
            <p className="text-xs font-mono tracking-wider text-[#6B6B65] mb-2">
              Service Interruption
            </p>
            <h1 className="font-display text-2xl font-semibold mb-3">
              Something went wrong while loading the storefront
            </h1>
            <p className="text-sm text-[#575751] mb-6 leading-relaxed">
              {this.state.errorMessage.startsWith('{')
                ? 'A database permission or connectivity error occurred. Please reload or sign in again.'
                : this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2A2A27] transition-colors cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
