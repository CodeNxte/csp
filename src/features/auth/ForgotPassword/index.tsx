"use client";
import { useState } from 'react';
import { useRouter } from "next/navigation";
import toast from 'react-hot-toast';
import { Card } from '@/components/ui/Card';
import { BackgroundFX } from '@/components/ui/BackgroundFX';
import { authService } from '@/services/auth.service';
import { ApiError } from '@/lib/http';
import AuthBrand from '@/components/shared/auth/AuthBrand';
import ForgotSuccessView from '@/features/auth/ForgotPassword/components/ForgotSuccessView';
import ForgotPasswordForm from '@/features/auth/ForgotPassword/components/ForgotPasswordForm';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setSent(true);
      toast.success('If that email exists, a reset link has been sent.');
    } catch (error) {
      const e2 = error as { response?: { data?: { message?: string } } } | null;
      toast.error(
        error instanceof ApiError ? error.message : (e2?.response?.data?.message || 'Something went wrong'),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-y-auto py-12 px-4 sm:px-6 bg-[linear-gradient(135deg,#EFF6FF_0%,#F5F7FF_50%,#F3EFFF_100%)]">
      <BackgroundFX variant="aurora" />
      <div className="relative z-10 w-full max-w-md max-h-full overflow-y-auto p-2 sm:p-4">
        <AuthBrand centered />

        <Card className="relative overflow-hidden rounded-[20px] border border-[#E2E8F0] bg-white p-6 shadow-card-hover sm:p-8">
          {sent ? (
            <ForgotSuccessView email={email} onBackToLogin={() => router.push('/login')} />
          ) : (
            <ForgotPasswordForm
              email={email}
              loading={loading}
              onEmailChange={(e) => setEmail(e.target.value)}
              onSubmit={handleSubmit}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
