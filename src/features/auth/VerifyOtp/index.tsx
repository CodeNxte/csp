"use client";
import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { ApiError } from '@/lib/http';
import AuthBrand from '@/components/shared/auth/AuthBrand';
import HeroPanel from '@/features/auth/VerifyOtp/components/HeroPanel';
import VerifyForm from '@/features/auth/VerifyOtp/components/VerifyForm';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth-store';
import { useGamifyStore } from '@/stores/gamify-store';
import {
  PENDING_STORAGE_KEY,
  OTP_TTL_MS,
  RESEND_COOLDOWN_S,
  OTP_LENGTH,
} from '@/features/auth/VerifyOtp/otpConfig';

/**
 * Email OTP verification step after registration.
 * The account exists but has no session until the emailed 6-digit code is confirmed.
 *
 * The page is only reachable as part of an active verification session: the email
 * is persisted in localStorage (written by the register/login step before
 * navigation) so the page survives a refresh. Direct access with no pending
 * session redirects away.
 */

function readPendingVerification() {
  try {
    const raw = localStorage.getItem(PENDING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.email) {
        return {
          email: String(parsed.email).toLowerCase(),
          emailDeliveryFailed: !!parsed.emailDeliveryFailed,
          ts: parsed.ts || Date.now(),
        };
      }
    }
  } catch {
    // ignore corrupted stored state
  }
  return null;
}

function clearPendingVerification() {
  try {
    localStorage.removeItem(PENDING_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

  function persistPendingVerification(email: string, emailDeliveryFailed: boolean) {
  try {
    const current = JSON.parse(localStorage.getItem(PENDING_STORAGE_KEY) || '{}') || {};
    localStorage.setItem(
      PENDING_STORAGE_KEY,
      JSON.stringify({
        ...current,
        email: (email || '').toLowerCase(),
        emailDeliveryFailed,
        ts: Date.now(),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export default function VerifyOtp() {
  const router = useRouter();
  const { completeVerification } = useAuthStore();
  const pending = useMemo(() => readPendingVerification(), []);

  const email = pending?.email || '';
  const [digits, setDigits] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [emailFailed, setEmailFailed] = useState(!!pending?.emailDeliveryFailed);
  const [formError, setFormError] = useState('');
  const [errorKey, setErrorKey] = useState(0);
  const [success, setSuccess] = useState(false);
  const [sessionStart, setSessionStart] = useState(() => pending?.ts || Date.now());
  const [now, setNow] = useState(() => Date.now());
  const submittingRef = useRef(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Route protection: without a pending session there is nothing to verify.
  // An elapsed 10-minute window no longer kicks the user out - the form
  // switches to an inline "expired" state with a resend action instead.
  useEffect(() => {
    if (!pending) {
      clearPendingVerification();
      toast.error('No pending verification found. Please register again.');
      router.replace('/register');
    }
  }, [pending, router]);

  // Live tick for the expiry countdown
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => () => {
    if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
  }, []);

  // Cooldown timer for resend
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const remainingMs = Math.max(0, OTP_TTL_MS - (now - sessionStart));
  const expired = !success && remainingMs <= 0;

  const handleVerify = async (code: string) => {
    const value = String(code ?? digits).replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (value.length !== OTP_LENGTH || submittingRef.current || success) return;
    submittingRef.current = true;
    setVerifying(true);
    setFormError('');
    try {
      const data = await authService.verifyOtp(email, value, 'email_verification');
      await completeVerification(data);
      try {
        await useGamifyStore.getState().refreshProgress().catch(() => {});
      } catch {
        // progress sync is non-critical
      }
      clearPendingVerification();
      setSuccess(true);
      toast.success('Email verified - welcome to CareerSphereAI!');
      redirectTimerRef.current = setTimeout(() => router.replace('/dashboard'), 1400);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } } | null;
      const message =
        err instanceof ApiError ? err.message : (e?.response?.data?.message || 'Verification failed. Please check the code and try again.');
      setFormError(message);
      setErrorKey((k) => k + 1);
      setDigits('');
    } finally {
      submittingRef.current = false;
      setVerifying(false);
    }
  };

  const handleDigitsChange = (code: string) => {
    setDigits(code);
    if (formError) setFormError('');
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending || !email) return;
    setResending(true);
    try {
      const data = await authService.requestOtp(email, 'email_verification');
      const deliveryFailed = data?.emailDeliveryFailed === true;
      if (deliveryFailed) {
        setEmailFailed(true);
        toast('Code could not be emailed. Click Resend to try again.');
      } else {
        setEmailFailed(false);
        toast.success('A new verification code has been sent.');
      }
      persistPendingVerification(email, deliveryFailed);
      // Restart the 10-minute clock from the fresh code
      setSessionStart(Date.now());
      setNow(Date.now());
      setDigits('');
      setFormError('');
      setCooldown(RESEND_COOLDOWN_S);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } } | null;
      toast.error(err instanceof ApiError ? err.message : (e?.response?.data?.message || 'Could not resend code. Please try again.'));
    } finally {
      setResending(false);
    }
  };

  const handlePasteCode = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const code = String(text || '').replace(/\D/g, '').slice(0, OTP_LENGTH);
      if (code) {
        setDigits(code);
        if (formError) setFormError('');
        if (code.length === OTP_LENGTH) handleVerify(code);
      } else {
        toast('No code found in your clipboard.');
      }
    } catch {
      toast('Clipboard access was blocked - type or paste the code instead.');
    }
  };

  const pasteSupported =
    typeof navigator !== 'undefined' && !!navigator.clipboard?.readText;

  return (
    <div className="flex h-dvh overflow-hidden bg-[linear-gradient(135deg,#EFF6FF_0%,#F5F7FF_50%,#F3EFFF_100%)]">
      <HeroPanel />

      <div className="relative h-full min-h-0 w-full overflow-y-auto lg:w-[45%] bg-white border-l border-[#E2E8F0]">
        <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-md">
            <div className="mb-4 flex justify-center lg:hidden">
              <AuthBrand homeLink />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <VerifyForm
                email={email}
                digits={digits}
                onDigitsChange={handleDigitsChange}
                onDigitsComplete={handleVerify}
                verifying={verifying}
                formError={formError}
                errorKey={errorKey}
                onSubmit={(e) => {
                  e.preventDefault();
                  handleVerify(digits);
                }}
                resending={resending}
                cooldown={cooldown}
                onResend={handleResend}
                emailFailed={emailFailed}
                remainingMs={remainingMs}
                expired={expired}
                success={success}
                onPasteCode={handlePasteCode}
                pasteSupported={pasteSupported}
              />
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
