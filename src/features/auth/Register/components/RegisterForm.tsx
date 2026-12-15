"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Eye, EyeOff, ArrowRight } from 'lucide-react';
import Link from "next/link";
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { STRENGTH_LABELS, STEP_TITLES } from '@/features/auth/Register/components/registerData';

/** The streamlined 2-step signup wizard. */
export type RegisterStep = 1 | 2;

/** Everything collected across the wizard steps. */
export interface RegisterFormState {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
}

export interface RegisterFormProps {
  step: RegisterStep;
  setStep: (step: RegisterStep) => void;
  form: RegisterFormState;
  updateField: (field: keyof RegisterFormState) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  canContinue: () => boolean;
  passwordStrength: () => number;
  showPassword: boolean;
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
  showConfirmPassword: boolean;
  setShowConfirmPassword: React.Dispatch<React.SetStateAction<boolean>>;
  error?: string | null;
  clientError?: string | null;
  isLoading?: boolean;
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export default function RegisterForm({
  step,
  setStep,
  form,
  updateField,
  passwordStrength,
  showPassword,
  setShowPassword,
  showConfirmPassword,
  setShowConfirmPassword,
  error,
  clientError,
  isLoading,
  handleSubmit,
}: RegisterFormProps) {
  const isStep1Valid = form.name.trim().length >= 2 && form.email.trim().includes('@');
  const isPasswordMatch = form.password && form.confirmPassword && form.password === form.confirmPassword;
  const isStep2Valid = form.password.length >= 8 && isPasswordMatch;

  return (
    <div className="min-h-dvh w-full flex-1 overflow-y-auto lg:w-[55%] bg-white flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="relative z-10 w-full max-w-md py-4">
        <div className="mb-8 flex justify-center lg:hidden">
          <BrandLogo size="lg" href="/" />
        </div>

        {/* 2-Step Progress Indicator */}
        <div className="mb-8 flex items-center justify-center gap-3">
          {[1, 2].map((s) => (
            <div key={s} className="flex items-center gap-3">
              <div
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-200',
                  step > s && 'bg-[#16A34A] text-white',
                  step === s && 'bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] text-white ring-2 ring-[#2563EB]/25 ring-offset-2 ring-offset-white',
                  step < s && 'border border-[#E2E8F0] bg-[#FAFBFF] text-[#94A3B8]'
                )}
              >
                {step > s ? <Check className="h-3.5 w-3.5" /> : s}
              </div>
              <span className={cn('text-xs font-semibold', step === s ? 'text-[#11183F]' : 'text-[#64748B]')}>
                {s === 1 ? 'Basic Details' : 'Security & Credentials'}
              </span>
              {s < 2 && (
                <div
                  className={cn(
                    'h-0.5 w-10 rounded-full transition-colors duration-200',
                    step > s ? 'bg-[#16A34A]' : 'bg-[#E2E8F0]'
                  )}
                />
              )}
            </div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <div className="mb-6 text-center">
            <Badge color="blue" className="mb-3">
              Create your account
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#11183F] lg:hidden">
              {STEP_TITLES[step]}
            </h1>
            <h2 className="hidden text-2xl font-extrabold tracking-tight text-[#11183F] lg:block">
              {STEP_TITLES[step]}
            </h2>
            <p className="mt-1 text-xs text-[#64748B] font-medium">
              {step === 1 ? 'Enter your basic details to get started.' : 'Set a secure password for your new account.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {(error || clientError) && (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-2 rounded-[12px] border border-[#DC2626]/25 bg-[#DC2626]/10 p-3.5 text-sm font-medium text-[#DC2626]"
                role="alert"
              >
                <span className="font-bold">!</span> {clientError || error}
              </motion.div>
            )}

            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  className="space-y-4"
                >
                  <Input
                    label="Full Name"
                    placeholder="e.g. John Doe"
                    value={form.name}
                    onChange={updateField('name')}
                    required
                    autoFocus
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={updateField('email')}
                    required
                  />

                  <Button
                    type="button"
                    variant="primary"
                    fullWidth
                    size="lg"
                    disabled={!isStep1Valid}
                    onClick={() => setStep(2)}
                  >
                    Continue <ArrowRight className="h-4 w-4" />
                  </Button>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  className="space-y-4"
                >
                  <div className="relative">
                    <Input
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      showPasswordToggle={false}
                      placeholder="At least 8 characters"
                      value={form.password}
                      onChange={updateField('password')}
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-[38px] text-[#64748B] transition-colors hover:text-[#11183F]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {form.password && (
                    <div>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className={cn(
                              'h-1.5 flex-1 rounded-full transition-colors duration-200',
                              i <= passwordStrength()
                                ? passwordStrength() >= 3
                                  ? 'bg-[#16A34A]'
                                  : 'bg-[#F59E0B]'
                                : 'bg-[#E2E8F0]'
                            )}
                          />
                        ))}
                      </div>
                      <p className="mt-1.5 text-[11px] font-medium text-[#64748B]">
                        {STRENGTH_LABELS[passwordStrength()]} — use 8+ chars with letters &amp; numbers
                      </p>
                    </div>
                  )}

                  <div className="relative">
                    <Input
                      label="Confirm Password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      showPasswordToggle={false}
                      placeholder="Re-enter your password"
                      value={form.confirmPassword || ''}
                      onChange={updateField('confirmPassword')}
                      error={form.confirmPassword && form.password !== form.confirmPassword ? 'Passwords do not match' : undefined}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute right-3 top-[38px] text-[#64748B] transition-colors hover:text-[#11183F]"
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-1/3"
                      size="lg"
                      onClick={() => setStep(1)}
                    >
                      Back
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      className="w-2/3"
                      size="lg"
                      isLoading={isLoading}
                      disabled={!isStep2Valid || isLoading}
                    >
                      Create Account <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          <p className="mt-6 text-center text-sm text-[#64748B]">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-[#2563EB] hover:underline">
              Sign in
            </Link>
          </p>
          <p className="mt-3 text-center text-xs text-[#64748B]">
            By creating an account, you agree to our{' '}
            <Link href="/terms" className="font-semibold text-[#11183F] hover:text-[#2563EB] hover:underline">Terms</Link> &amp;{' '}
            <Link href="/privacy-policy" className="font-semibold text-[#11183F] hover:text-[#2563EB] hover:underline">Privacy Policy</Link>.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
