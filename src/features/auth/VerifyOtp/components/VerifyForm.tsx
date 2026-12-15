"use client";
 
import Link from "next/link";
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Mail,
  ArrowRight,
  AlertCircle,
  ClipboardPaste,
  RotateCcw,
  CheckCircle2,
  TimerOff,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import OtpInputs from '@/features/auth/VerifyOtp/components/OtpInputs';
import { OTP_TTL_MS } from '@/features/auth/VerifyOtp/otpConfig';
import type { FormEvent } from 'react';

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface VerifyFormProps {
  email: string;
  digits: string;
  onDigitsChange: (value: string) => void;
  onDigitsComplete: (code: string) => void;
  verifying: boolean;
  formError: string;
  errorKey: number;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  resending: boolean;
  cooldown: number;
  onResend: () => void;
  emailFailed: boolean;
  remainingMs: number;
  expired: boolean;
  success: boolean;
  onPasteCode: () => void;
  pasteSupported: boolean;
}

export default function VerifyForm({
  email,
  digits,
  onDigitsChange,
  onDigitsComplete,
  verifying,
  formError,
  errorKey,
  onSubmit,
  resending,
  cooldown,
  onResend,
  emailFailed,
  remainingMs,
  expired,
  success,
  onPasteCode,
  pasteSupported,
}: VerifyFormProps) {
  // ── Success state ──────────────────────────────────────────────
  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="py-4 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
          className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-[16px] bg-[#16A34A]/10 border border-[#16A34A]/25 text-[#16A34A]"
        >
          <CheckCircle2 className="h-9 w-9" />
        </motion.div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[#11183F]">Email verified</h2>
        <p className="mt-2 text-sm text-[#64748B] font-medium">Welcome to CareerSphereAI — setting up your dashboard…</p>
        <div className="mx-auto mt-5 flex max-w-[220px] items-center justify-center gap-2 text-xs font-medium text-[#64748B]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" /> Taking you in…
        </div>
      </motion.div>
    );
  }

  // ── Expired state ──────────────────────────────────────────────
  if (expired) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="py-4 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#F59E0B]/10 border border-[#F59E0B]/25 text-[#D97706]">
          <TimerOff className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-extrabold tracking-tight text-[#11183F]">This code has expired</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-[#64748B] font-medium">
          Verification codes last 10 minutes. Request a fresh one and we&apos;ll restart the clock.
        </p>
        <Button variant="primary" fullWidth size="lg" className="mt-6" onClick={onResend} isLoading={resending}>
          {!resending && (
            <>
              <RotateCcw className="h-4 w-4" /> Send a new code
            </>
          )}
        </Button>
        <p className="mt-4 text-center text-xs text-[#64748B]">
          Wrong email?{' '}
          <Link href="/register" className="font-semibold text-[#2563EB] hover:underline">
            Register again
          </Link>
        </p>
      </motion.div>
    );
  }

  const timePct = Math.max(0, Math.min(100, (remainingMs / OTP_TTL_MS) * 100));
  const lowTime = remainingMs < 2 * 60 * 1000;

  return (
    <>
      <div className="mb-5">
        <Badge color="blue" className="mb-2.5">
          <ShieldCheck className="h-3 w-3" /> Step 2
        </Badge>
        <h2 className="text-xl font-extrabold tracking-tight text-[#11183F] sm:text-2xl">Check your inbox</h2>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-[#64748B] font-medium">
          <Mail className="h-4 w-4 shrink-0 text-[#64748B]" />
          <span>
            We sent a 6-digit code to <span className="font-semibold text-[#11183F]">{email}</span>
          </span>
        </p>
      </div>

      {emailFailed && (
        <div className="mb-4 flex items-start gap-2 rounded-[12px] border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-3 text-sm font-medium text-[#1E293B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
          <p>If you don&apos;t see the code, check spam or promotions or resend below.</p>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Enter code</label>
            {pasteSupported && (
              <button
                type="button"
                onClick={onPasteCode}
                disabled={verifying}
                className="flex items-center gap-1 text-xs font-semibold text-[#2563EB] transition-opacity hover:underline disabled:opacity-50"
              >
                <ClipboardPaste className="h-3.5 w-3.5" /> Paste
              </button>
            )}
          </div>

          <OtpInputs
            value={digits}
            onChange={onDigitsChange}
            onComplete={onDigitsComplete}
            disabled={verifying}
            hasError={!!formError}
            errorKey={errorKey}
          />

          {formError ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              role="alert"
              className="mt-2.5 flex items-start justify-center gap-1.5 text-center text-[13px] font-medium text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {formError}
            </motion.p>
          ) : (
            <p className="mt-2 text-center text-xs text-[#64748B]">
              {digits.length > 0 ? 'Verifying automatically when complete…' : 'Tip: you can paste the full code at once.'}
            </p>
          )}
        </div>

        <Button type="submit" variant="primary" fullWidth size="lg" isLoading={verifying} disabled={digits.length !== 6}>
          {!verifying && (
            <>
              Verify &amp; Continue <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      {/* Expiry countdown */}
      <div className="mt-4 rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] px-4 py-2.5">
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-[#64748B]">Code expires in</span>
          <span className={`font-mono font-bold tabular-nums ${lowTime ? 'text-[#F59E0B]' : 'text-[#11183F]'}`}>
            {formatRemaining(remainingMs)}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EEF2FF]">
          <div
            className={`h-full rounded-full transition-[width] duration-1000 ${
              lowTime ? 'bg-[#F59E0B]' : 'bg-[#2563EB]'
            }`}
            style={{ width: `${timePct}%` }}
          />
        </div>
      </div>

      <div className="mt-4 space-y-1.5 text-center">
        <p className="text-sm text-[#64748B]">
          Didn&apos;t get the code?{' '}
          <button
            type="button"
            onClick={onResend}
            disabled={resending || cooldown > 0}
            className="font-semibold text-[#2563EB] hover:underline disabled:opacity-50"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
          </button>
        </p>
        <p className="text-xs text-[#64748B]">
          Wrong email?{' '}
          <Link href="/register" className="font-semibold text-[#2563EB] hover:underline">
            Register again
          </Link>
        </p>
      </div>
    </>
  );
}
