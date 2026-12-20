"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Lock, ArrowRight, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch } from "@/lib/http";
import toast from "react-hot-toast";

export default function ResetPasswordPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await apiFetch(`/api/auth/reset-password/${encodeURIComponent(params.token)}`, {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      toast.success("Password updated! Please sign in.");
      router.push("/login");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Reset token invalid or expired";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      icon={<ShieldCheck className="h-6 w-6" />}
      title="Choose a new password"
      subtitle="Enter a strong password of at least 8 characters to secure your account."
      footer={
        <Link href="/login" className="font-bold text-[#3185F6] hover:underline">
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

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="New Password"
          type="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          icon={<Lock className="h-4 w-4" />}
          required
        />
        <Input
          label="Confirm Password"
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-enter your new password"
          icon={<Lock className="h-4 w-4" />}
          required
        />
        <Button type="submit" fullWidth size="lg" loading={loading}>
          <span>Save Password</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
    </AuthShell>
  );
}
