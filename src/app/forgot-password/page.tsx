"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch } from "@/lib/http";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: email.trim() }),
      });
      setSent(true);
      toast.success("Password reset instructions sent if the email exists.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send reset email");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6FF] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md rounded-[24px] border border-[#E1E5F5] bg-white p-6 sm:p-8 shadow-soft space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-[#111B55]">Reset your password</h1>
          <p className="text-sm text-[#68739B]">Enter your registered email and we&apos;ll send a reset link.</p>
        </div>

        {sent ? (
          <div className="rounded-2xl bg-[#16B981]/10 border border-[#16B981]/25 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#16B981] shrink-0 mt-0.5" />
            <p className="text-sm text-[#111B55]">
              If an account matches <strong>{email}</strong>, a password reset link is on its way.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              icon={<Mail className="h-4 w-4" />}
              required
            />
            <Button type="submit" fullWidth size="lg" loading={loading}>
              <span>Send Reset Link</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}

        <div className="text-center text-xs">
          <Link href="/login" className="font-semibold text-[#3185F6] hover:underline">
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
