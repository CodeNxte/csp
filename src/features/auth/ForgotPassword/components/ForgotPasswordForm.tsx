"use client";
import { Mail, ChevronLeft } from 'lucide-react';
import Link from "next/link";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

export interface ForgotPasswordFormProps {
  email: string;
  loading?: boolean;
  onEmailChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export default function ForgotPasswordForm({ email, loading, onEmailChange, onSubmit }: ForgotPasswordFormProps) {
  return (
    <>
      <Link
        href="/login"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#2563EB]"
      >
        <ChevronLeft className="h-3.5 w-3.5" /> Back to login
      </Link>

      <div className="mb-6">
        <Badge color="blue" className="mb-3">Password reset</Badge>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#11183F]">Reset your password</h1>
        <p className="mt-2 text-sm text-[#64748B] font-medium">
          Enter your account email and we will send a secure reset link.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={onEmailChange}
          disabled={loading}
          prefixIcon={Mail}
          required
        />
        <Button type="submit" variant="primary" fullWidth size="lg" isLoading={loading}>
          Send reset link
        </Button>
      </form>
    </>
  );
}
