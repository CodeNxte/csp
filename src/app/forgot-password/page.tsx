"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowRight, CheckCircle2, KeyRound } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch } from "@/lib/http";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: email.trim() }),
      });
      setSent(true);
      toast.success("Password reset instructions sent if the email exists.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send reset email";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      icon={<KeyRound className="h-6 w-6" />}
      title="Reset your password"
      subtitle="Enter your registered email and we'll send a secure reset link."
      footer={
        <Link href="/login" className="font-bold text-[#3185F6] hover:underline">
          Return to Sign In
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

      {sent ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#16B981]/10 border border-[#16B981]/25 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#16B981] shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm text-[#111B55]">
              <p className="font-bold">Check your inbox</p>
              <p className="text-xs text-[#475280] leading-relaxed">
                If an account matches <strong className="text-[#111B55]">{email}</strong>, a password reset link is on its way.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => setSent(false)}
          >
            Try a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
          <Button type="submit" fullWidth size="lg" loading={loading}>
            <span>Send Reset Link</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
