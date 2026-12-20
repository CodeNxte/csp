"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail, Lock, Sparkles } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch, setClientAuthToken } from "@/lib/http";
import { useAuthStore, type AuthUser } from "@/stores/auth-store";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter your email address and password.");
      return;
    }
    setLoading(true);
    try {
      setClientAuthToken(null);
      const data = await apiFetch<{ user: AuthUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      setUser(data.user);
      toast.success("Welcome back to CareerSphereAI!");
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoCandidate = async () => {
    setError("");
    setDemoLoading(true);
    try {
      const data = await apiFetch<{ user: AuthUser; token?: string }>("/api/auth/demo", {
        method: "POST",
        body: JSON.stringify({ role: "student" }),
      });
      if (data?.token) setClientAuthToken(data.token);
      if (data?.user) setUser(data.user);
      toast.success("Signed in as Demo Candidate");
      router.push("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Demo login unavailable";
      setError(msg);
      toast.error(msg);
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <AuthShell
      showShowcase
      title="Welcome back"
      subtitle="Sign in to track your CareerScore™ and continue practicing."
      showcaseTitle="Pick up right where your preparation left off"
      showcaseSubtitle="Return to your role roadmap, latest ATS feedback, aptitude sprints, and AI interview history."
      footer={
        <>
          New to CareerSphereAI?{" "}
          <Link href="/register" className="font-bold text-[#3185F6] hover:underline">
            Create free account
          </Link>
        </>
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
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          icon={<Lock className="h-4 w-4" />}
          required
        />

        <div className="flex items-center justify-between gap-2 text-xs pt-0.5">
          <Link href="/forgot-password" className="font-semibold text-[#3185F6] hover:underline">
            Forgot password?
          </Link>
          <Link href="/admin-login" className="font-semibold text-[#68739B] hover:text-[#111B55] transition-colors">
            Admin Sign In
          </Link>
        </div>

        <Button type="submit" fullWidth size="lg" loading={loading} disabled={demoLoading}>
          <span>Sign In</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="relative flex py-0.5 items-center">
        <div className="flex-grow border-t border-[#E1E5F5]" />
        <span className="shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-[#68739B]">Or</span>
        <div className="flex-grow border-t border-[#E1E5F5]" />
      </div>

      <Button
        type="button"
        variant="soft"
        fullWidth
        size="lg"
        loading={demoLoading}
        disabled={loading}
        onClick={handleDemoCandidate}
      >
        <Sparkles className="h-4 w-4" />
        <span>Continue as Demo Candidate</span>
      </Button>
    </AuthShell>
  );
}
