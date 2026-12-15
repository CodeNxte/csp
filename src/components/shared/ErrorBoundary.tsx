"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
}

/**
 * Client-side safety net for render errors outside of a Next.js `error.tsx`
 * boundary (e.g. provider-level failures). Route-level errors are handled by the
 * App Router's per-segment `error.tsx` files.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (process.env.NODE_ENV === "development") {
      console.error("ErrorBoundary caught:", error, errorInfo);
    }
  }

  handleRetry = () => this.setState({ hasError: false, error: null });

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[400px] w-full flex-col items-center justify-center px-4 text-center">
          <div className="max-w-md rounded-xl border border-border bg-bgSurfaceHi p-8">
            <div className="mb-4 text-4xl" aria-hidden>
              ⚠️
            </div>
            <h2 className="mb-2 text-xl font-semibold text-text">Something went wrong</h2>
            <p className="mb-6 text-text/70">
              An unexpected error occurred. Please try again or contact support if the problem persists.
            </p>
            <button
              type="button"
              onClick={this.handleRetry}
              className="rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent/90"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
