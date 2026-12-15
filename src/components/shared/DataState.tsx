"use client";
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { apiErrorMessage } from '@/lib/http';

/** Lifecycle of a remote fetch. */
export type DataStatus = 'idle' | 'loading' | 'success' | 'error';

/** Which GlobalLoader variant to use while pending. */
export type DataLoaderVariant = 'page' | 'section';

export interface DataStateProps {
  status?: DataStatus;
  /** React Query style alternative to status; status wins when both are set. */
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: (() => void) | null;
  /** Render `empty` instead of children when the fetch succeeded with no data. */
  isEmpty?: boolean;
  empty?: ReactNode;
  loader?: DataLoaderVariant;
  loaderLabel?: string;
  errorTitle?: ReactNode;
  /** Overrides any message derived from `error`. */
  errorMessage?: string;
  className?: string;
  /** Render-prop form is only invoked on success with non-empty data. */
  children?: ReactNode | (() => ReactNode);
}

/**
 * Standard API-data lifecycle wrapper. Enforces the rule:
 *   fully-loaded content  OR  loader  OR  error+retry  OR  empty-state
 * - never stale/partial/mixed UI.
 *
 * Props:
 * - status: 'idle' | 'loading' | 'success' | 'error'  (preferred), or
 * - isLoading / isError / error (React Query style) - status wins if both.
 * - isEmpty: show `empty` instead of children on success with no data.
 * - loader: 'page' | 'section' variant passthrough (+ label).
 * - onRetry: re-fetch callback; renders a Retry button on error.
 * - children: render-props or node. As a function it receives nothing and
 *   is called ONLY on success+non-empty (fresh data guaranteed).
 */
export function DataState({
  status,
  isLoading = false,
  isError = false,
  error = null,
  onRetry = null,
  isEmpty = false,
  empty = null,
  loader = 'section',
  loaderLabel,
  errorTitle = 'Something went wrong',
  errorMessage,
  className,
  children,
}: DataStateProps) {
  const resolved: DataStatus = status || (isLoading ? 'loading' : isError ? 'error' : 'success');

  if (resolved === 'loading' || resolved === 'idle') {
    return (
      <GlobalLoader
        variant={loader === 'page' ? 'page' : 'section'}
        label={loaderLabel || (loader === 'page' ? 'Loading…' : 'Loading…')}
        className={className}
      />
    );
  }

  if (resolved === 'error') {
    const message =
      errorMessage ||
      apiErrorMessage(error, typeof error === 'string' ? error : '') ||
      'We could not load this content. Your data is safe - check your connection and try again.';
    return (
      <div
        className={cn('flex flex-col items-center justify-center px-4 py-10 text-center', className)}
        role="alert"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-[#DC2626]/20 bg-[#DC2626]/10">
          <AlertTriangle className="h-5 w-5 text-[#DC2626]" />
        </div>
        <p className="mt-3 text-sm font-bold text-[#11183F]">{errorTitle}</p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#64748B]">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center gap-1.5 rounded-[10px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        )}
      </div>
    );
  }

  if (isEmpty) {
    return <>{empty}</>;
  }

  return <>{typeof children === 'function' ? children() : children}</>;
}

export default DataState;
