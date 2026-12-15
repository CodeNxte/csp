"use client";

import Link from "next/link";
import { motion } from 'framer-motion';
import { Eye, EyeOff, ShieldCheck, ArrowRight, Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

/** The two-field admin credential form. */
export interface AdminLoginFormState {
  email: string;
  password: string;
}

export interface AdminLoginFormProps {
  form: AdminLoginFormState;
  /** Returns an onChange handler bound to one field. */
  updateField: (field: keyof AdminLoginFormState) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  error?: string | null;
  isLoading?: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export default function AdminLoginForm({
  form,
  updateField,
  showPassword,
  setShowPassword,
  error,
  isLoading,
  onSubmit,
}: AdminLoginFormProps) {
  return (
    <div className="min-h-dvh w-full flex-1 overflow-y-auto lg:w-[45%] bg-white flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="relative z-10 w-full max-w-md py-4">
        <div className="mb-8 flex items-center justify-center gap-2 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#EFF6FF] border border-[#C7D9FF] text-[#2563EB]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold text-[#11183F] tracking-tight">
            Career<span className="text-[#2563EB]">Sphere</span><span className="text-[#6D28D9]">AI</span>{" "}
            <span className="text-xs font-semibold text-[#64748B]">Admin</span>
          </span>
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <div className="mb-8">
            <Badge color="ai" className="mb-3">Admin Portal</Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#11183F]">Administrator Access</h2>
            <p className="mt-1 text-sm text-[#64748B]">Sign in with your elevated admin credentials</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            {error && (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-2 rounded-[12px] border border-[#DC2626]/25 bg-[#DC2626]/10 p-3 text-sm font-medium text-[#DC2626]"
                role="alert"
              >
                <span className="font-bold">!</span> {error}
              </motion.div>
            )}

            <Input
              label="Admin email"
              type="email"
              placeholder="admin@yourdomain.com"
              value={form.email}
              onChange={updateField('email')}
              prefixIcon={Mail}
              required
              autoComplete="username"
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                showPasswordToggle={false}
                placeholder="Enter your password"
                value={form.password}
                onChange={updateField('password')}
                prefixIcon={Lock}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-[38px] text-[#64748B] transition-colors hover:text-[#11183F] cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <Button type="submit" variant="primary" fullWidth size="lg" isLoading={isLoading}>
              {!isLoading && 'Sign in to Admin'} <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E2E8F0]" />
            </div>
          </div>

          <Link href="/login" className="block">
            <Button variant="secondary" fullWidth size="lg">
              Back to User Login <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>

          <p className="mt-6 text-center text-xs text-[#64748B] font-medium">
            This area is restricted. Unauthorized access attempts are monitored and recorded.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
