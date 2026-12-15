"use client";
import { useState, type FormEvent, type ChangeEvent } from 'react';
import { useRouter } from "next/navigation";
import { useAuthStore } from '@/stores/auth-store';
import AdminHeroPanel from '@/features/auth/AdminLogin/components/AdminHeroPanel';
import AdminLoginForm, { type AdminLoginFormState } from '@/features/auth/AdminLogin/components/AdminLoginForm';

export default function AdminLogin() {
  const router = useRouter();
  const { adminLogin, isLoading, error, clearError } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await adminLogin(form);
      router.push('/admin');
    } catch {
      // error managed by store
    }
  };

  const updateField = (field: keyof AdminLoginFormState) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) clearError();
  };

  return (
    <div className="flex min-h-dvh bg-[#F8FAFC]">
      <AdminHeroPanel />
      <AdminLoginForm
        form={form}
        updateField={updateField}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        error={error}
        isLoading={isLoading}
        onSubmit={handleSubmit}
      />
    </div>
  );
}