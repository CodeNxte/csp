"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, ArrowRight, Mail, KeyRound } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch } from "@/lib/http";
import { useAuthStore, type AuthUser } from "@/stores/auth-store";
import toast from "react-hot-toast";

function VerifyOtpInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { setUser } = useAuthStore();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!email.trim() || otp.trim().length < 6) {
      setError("Please enter your email and the 6-digit verification code.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser }>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), otp: otp.trim(), type: "email_verification" }),
      });
      if (res.user) setUser(res.user);
      toast.success("Email verified! Welcome to CareerSphereAI.");
      router.push("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid verification code";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setError("Enter your registered email address first to resend a code.");
      return;
    }
    setError("");
    setInfo("");
    setResending(true);
    try {
      await apiFetch("/api/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), type: "email_verification" }),
      });
      setInfo("A fresh 6-digit verification code has been sent.");
      toast.success("A new code has been sent.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not resend OTP";
      setError(msg);
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      icon={<ShieldCheck className="h-6 w-6" />}
      title="Verify your email"
      subtitle="Enter the 6-digit code sent to your inbox to activate your account."
      footer={
        <Link href="/login" className="font-semibold text-[#68739B] hover:text-[#111B55]">
          Back to Sign In
        </Link>
      }
    >
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EF476F]/30 bg-[#EF476F]/10 px-4 py-3 text-xs font-semibold text-[#C82952]"
        >
          {error}
        </div>
      )}
      {info && (
        <div className="rounded-xl border border-[#16B981]/30 bg-[#16B981]/10 px-4 py-3 text-xs font-semibold text-[#0F8A61]">
          {info}
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-4" noValidate>
        <Input
          label="Email Address"
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          icon={<Mail className="h-4 w-4" />}
          required
        />
        <Input
          label="6-Digit Verification Code"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="000000"
          icon={<KeyRound className="h-4 w-4" />}
          className="tracking-[0.28em] font-bold"
          required
        />
        <Button type="submit" fullWidth size="lg" loading={loading}>
          <span>Verify &amp; Enter Workspace</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E1E5F5]">
        <span className="text-[#68739B]">Didn&apos;t receive a code?</span>
        <button
          type="button"
          disabled={resending}
          onClick={handleResend}
          className="font-bold text-[#3185F6] hover:underline disabled:opacity-60 cursor-pointer"
        >
          {resending ? "Sending..." : "Resend code"}
        </button>
      </div>
    </AuthShell>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <VerifyOtpInner />
    </Suspense>
  );
}
