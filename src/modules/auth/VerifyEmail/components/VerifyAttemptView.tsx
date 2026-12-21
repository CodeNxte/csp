"use client";
import { MailCheck, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface VerifyAttemptViewProps {
  loading?: boolean;
  /** Verification failure message, when one occurred. */
  error?: string | null;
  onRetry: () => void;
}

export default function VerifyAttemptView({ loading, error, onRetry }: VerifyAttemptViewProps) {
  return (
    <>
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[16px] bg-[#EFF6FF] border border-[#C7D9FF] text-[#2563EB]">
        {loading ? (
          <Loader2 className="w-8 h-8 animate-spin text-[#2563EB]" />
        ) : error ? (
          <AlertCircle className="w-8 h-8 text-[#DC2626]" />
        ) : (
          <MailCheck className="w-8 h-8 text-[#2563EB]" />
        )}
      </div>

      <h1 className="text-xl font-extrabold text-[#11183F]">
        {loading ? 'Verifying...' : error ? 'Verification failed' : 'One moment...'}
      </h1>

      <p className="mt-2 text-sm text-[#64748B] font-medium">
        {loading
          ? 'Please wait while we verify your email...'
          : error
            ? error
            : 'Initializing verification...'}
      </p>

      <div className="mt-8">
        {!loading && !error && (
          <p className="text-xs text-[#64748B] mb-4 font-normal">
            If you are not redirected, click below to retry.
          </p>
        )}
        <Button onClick={onRetry} disabled={loading} isLoading={loading} variant="primary" fullWidth>
          {loading ? 'Verifying...' : 'Try verification again'}
        </Button>
      </div>
    </>
  );
}
