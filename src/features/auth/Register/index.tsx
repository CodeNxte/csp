"use client";

import { useState, type FormEvent, type ChangeEvent } from 'react';
import { useRouter } from "next/navigation";
import toast from 'react-hot-toast';
import { useAuthStore } from '@/stores/auth-store';
import LeftPanel from '@/features/auth/Register/components/LeftPanel';
import RegisterForm, { type RegisterFormState, type RegisterStep } from '@/features/auth/Register/components/RegisterForm';

export default function Register() {
  const router = useRouter();
  const { register, isLoading, error, clearError } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [form, setForm] = useState<RegisterFormState>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [step, setStep] = useState<RegisterStep>(1);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;
    setClientError(null);

    if (form.password.length < 8) {
      setClientError("Password must be at least 8 characters long.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setClientError("Passwords do not match.");
      return;
    }

    try {
      const result = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      // Registration sets a temporary session and OTP email.
      // Account creation completes upon OTP verification.
      const registered = result as { email?: string; emailDeliveryFailed?: boolean } | null;
      const pending = {
        email: (registered?.email || form.email || '').toLowerCase().trim(),
        emailDeliveryFailed: !!registered?.emailDeliveryFailed,
        ts: Date.now(),
      };
      localStorage.setItem('pendingVerification', JSON.stringify(pending));
      if (pending.emailDeliveryFailed) {
        toast('We could not email the verification code. Use Resend on the next screen to try again.');
      } else {
        toast.success('Verification code sent! Check your email.');
      }
      router.push('/verify-otp');
    } catch (err) {
      const e = err as { response?: { data?: { message?: string; errorCode?: string } }; message?: string } | null;
      const serverMsg = e?.response?.data?.message;
      const message = serverMsg || e?.message || error || 'Registration failed';
      toast.error(message);
      clearError();
    }
  };

  const updateField = (field: keyof RegisterFormState) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (clientError) setClientError(null);
    if (error) clearError();
  };

  const canContinue = () => {
    if (step === 1) {
      return form.name.trim().length >= 2 && form.email.trim().includes('@');
    }
    if (step === 2) {
      return form.password.length >= 8 && form.password === form.confirmPassword;
    }
    return true;
  };

  const passwordStrength = () => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  };

  return (
    <div className="relative flex min-h-dvh bg-[url('/image.png')] bg-cover bg-center bg-no-repeat">
      {/* Left - Hero Panel */}
      <LeftPanel />

      {/* Right - Streamlined 2-Step Form Panel */}
      <RegisterForm
        step={step}
        setStep={setStep}
        form={form}
        updateField={updateField}
        canContinue={canContinue}
        passwordStrength={passwordStrength}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        showConfirmPassword={showConfirmPassword}
        setShowConfirmPassword={setShowConfirmPassword}
        error={error}
        clientError={clientError}
        isLoading={isLoading}
        handleSubmit={handleSubmit}
      />
    </div>
  );
}
