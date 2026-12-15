"use client";
import { ChevronLeft, LockKeyhole, KeyRound } from 'lucide-react';
import Link from "next/link";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';

export interface ResetFormProps {
  newPassword: string;
  confirmPassword: string;
  /** Server or validation error. */
  error?: string | null;
  loading?: boolean;
  onNewPasswordChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onConfirmPasswordChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  /** 0-4, driving the strength meter. */
  strength: () => number;
}

/** Band labels indexed by strength(); index 4 is the strongest. */
const STRENGTH_LABELS = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];

export default function ResetForm({
  newPassword,
  confirmPassword,
  error,
  loading,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
  strength,
}: ResetFormProps) {
  return (
    <>
      <Link href="/login" className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#2563EB]">
        <ChevronLeft className="h-3.5 w-3.5" /> Back to login
      </Link>
      <div className="mb-6">
        <Badge color="blue" className="mb-3">New password</Badge>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#11183F]">Choose a new password</h1>
        <p className="mt-2 text-sm text-[#64748B] font-medium">
          Use at least 8 characters. Your old password will stop working immediately.
        </p>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="relative">
          <Input
            label="New password"
            type="password"
            placeholder="8+ characters"
            value={newPassword}
            onChange={onNewPasswordChange}
            disabled={loading}
            prefixIcon={KeyRound}
            required
          />
        </div>
        {newPassword && (
          <div>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((i: number) => (
                <div
                  key={i}
                  className={cn(
                    'h-1.5 flex-1 rounded-full transition-colors duration-200',
                    i <= strength() ? (strength() >= 3 ? 'bg-[#16A34A]' : 'bg-[#F59E0B]') : 'bg-[#E2E8F0]'
                  )}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[11px] font-medium text-[#64748B]">
              {STRENGTH_LABELS[strength()] ?? STRENGTH_LABELS[0]}
            </p>
          </div>
        )}
        <Input
          label="Confirm password"
          type="password"
          placeholder="Confirm password"
          value={confirmPassword}
          onChange={onConfirmPasswordChange}
          disabled={loading}
          prefixIcon={LockKeyhole}
          error={error && newPassword !== confirmPassword ? error : undefined}
          required
        />
        {error && newPassword === confirmPassword && (
          <p className="text-xs font-medium text-[#DC2626]" role="alert">{error}</p>
        )}
        <Button type="submit" variant="primary" fullWidth size="lg" isLoading={loading}>
          Reset password
        </Button>
      </form>
    </>
  );
}
