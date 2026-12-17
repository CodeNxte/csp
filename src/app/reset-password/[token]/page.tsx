"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Lock, ArrowRight } from "lucide-react";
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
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
      toast.error(err instanceof Error ? err.message : "Reset token invalid or expired");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6FF] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md rounded-[24px] border border-[#E1E5F5] bg-white p-6 sm:p-8 shadow-soft space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-[#111B55]">Choose new password</h1>
          <p className="text-sm text-[#68739B]">Enter a strong password of at least 8 characters.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="New Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock className="h-4 w-4" />}
            required
          />
          <Input
            label="Confirm Password"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            icon={<Lock className="h-4 w-4" />}
            required
          />
          <Button type="submit" fullWidth size="lg" loading={loading}>
            <span>Save Password</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="text-center text-xs">
          <Link href="/login" className="font-semibold text-[#3185F6] hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
