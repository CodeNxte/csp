"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, ArrowRight } from "lucide-react";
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

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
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
      toast.error(err instanceof Error ? err.message : "Invalid verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) return;
    setResending(true);
    try {
      await apiFetch("/api/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), type: "email_verification" }),
      });
      toast.success("A new code has been sent.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not resend OTP");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6FF] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md rounded-[24px] border border-[#E1E5F5] bg-white p-6 sm:p-8 shadow-soft space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#111B55]">Verify your email</h1>
            <p className="text-xs text-[#68739B]">Enter the 6-digit code sent to your inbox.</p>
          </div>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input label="6-Digit Verification Code" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" required />
          <Button type="submit" fullWidth size="lg" loading={loading}>
            <span>Verify & Enter Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="flex items-center justify-between text-xs pt-2">
          <button
            type="button"
            disabled={resending}
            onClick={handleResend}
            className="font-semibold text-[#3185F6] hover:underline cursor-pointer"
          >
            {resending ? "Sending..." : "Resend code"}
          </button>
          <Link href="/login" className="text-[#68739B] hover:text-[#111B55]">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F6FF]" />}>
      <VerifyOtpInner />
    </Suspense>
  );
}
