"use client";
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { ApiError } from '@/lib/http';
import { Card } from '@/components/ui/Card';
import { BackgroundFX } from '@/components/ui/BackgroundFX';
import { authService } from '@/services/auth.service';
import SuccessView from '@/features/auth/ResetPassword/components/SuccessView';
import ResetForm from '@/features/auth/ResetPassword/components/ResetForm';

export default function ResetPassword() {
  const params = useParams();
  const searchParams = useSearchParams();
  const rawToken = params.token;
  const token = useMemo(
    () => (Array.isArray(rawToken) ? rawToken[0] : rawToken) || searchParams.get('token'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchParams],
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!token) {
      toast.error('The password reset link is invalid or has expired.');
      router.replace('/login');
    }
  }, [router, token]);

  const strength = () => {
    const p = newPassword;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      await authService.resetPassword(token!, newPassword);
      setSuccess(true);
      toast.success('Password reset successfully. Please log in.');
      setTimeout(() => router.push('/login'), 1500);
    } catch (error) {
      const e = error as { response?: { data?: { message?: string } } } | null;
      const message = error instanceof ApiError ? error.message : (e?.response?.data?.message || 'Something went wrong');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-y-auto py-12 px-4 sm:px-6 bg-[linear-gradient(135deg,#EFF6FF_0%,#F5F7FF_50%,#F3EFFF_100%)]">
      <BackgroundFX variant="orbs" />
      <div className="relative z-10 w-full max-w-md max-h-full overflow-y-auto p-2 sm:p-4">
        <Card className="rounded-[20px] border border-[#E2E8F0] bg-white p-6 shadow-card-hover sm:p-8">
          {success ? (
            <SuccessView />
          ) : (
            <ResetForm
              newPassword={newPassword}
              confirmPassword={confirmPassword}
              error={error}
              loading={loading}
              onNewPasswordChange={(e) => setNewPassword(e.target.value)}
              onConfirmPasswordChange={(e) => setConfirmPassword(e.target.value)}
              onSubmit={handleSubmit}
              strength={strength}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
