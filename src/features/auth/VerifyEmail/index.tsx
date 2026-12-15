"use client";
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { ApiError } from '@/lib/http';
import { Card } from '@/components/ui/Card';
import { BackgroundFX } from '@/components/ui/BackgroundFX';
import { authService } from '@/services/auth.service';
import AuthBrand from '@/components/shared/auth/AuthBrand';
import VerifySuccessView from '@/features/auth/VerifyEmail/components/VerifySuccessView';
import VerifyAttemptView from '@/features/auth/VerifyEmail/components/VerifyAttemptView';

export default function VerifyEmail() {
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const rawToken = params.token;
  const token = (Array.isArray(rawToken) ? rawToken[0] : rawToken) || searchParams.get('token') || '';

  useEffect(() => {
    if (!token) {
      toast.error('The verification link is invalid or has expired.');
      router.replace('/login');
    }
  }, [token, router]);

  const handleVerify = useCallback(async (): Promise<void> => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      await authService.verifyEmail(token);
      setVerified(true);
      toast.success('Email verified successfully.');
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } } | null;
      const message = err instanceof ApiError ? err.message : (e?.response?.data?.message || 'Verification failed');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    // One-time verification triggered by the URL token on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (token && !verified && !loading && !error) handleVerify();
  }, [token, verified, loading, error, handleVerify]);

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-y-auto py-12 px-4 sm:px-6 bg-[linear-gradient(135deg,#EFF6FF_0%,#F5F7FF_50%,#F3EFFF_100%)]">
      <BackgroundFX variant="aurora" />
      <div className="relative z-10 w-full max-w-md max-h-full overflow-y-auto p-2 sm:p-4">
        <AuthBrand centered />

        <Card className="rounded-[20px] border border-[#E2E8F0] bg-white p-6 text-center shadow-card-hover sm:p-8">
          {verified ? (
            <VerifySuccessView onDashboard={() => router.push('/dashboard')} />
          ) : (
            <VerifyAttemptView
              loading={loading}
              error={error}
              onRetry={handleVerify}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
