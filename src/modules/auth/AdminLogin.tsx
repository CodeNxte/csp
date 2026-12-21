"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Mail, Lock, ArrowRight, Sparkles } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch, setClientAuthToken } from "@/lib/http";
import { useAuthStore, type AuthUser } from "@/stores/auth-store";
import toast from "react-hot-toast";

export function AdminLogin() {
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
    if (!email.trim() || !password) {
      setError("Please enter your administrator email and password.");
      return;
    }
    setLoading(true);
    try {
      setClientAuthToken(null);
      const data = await apiFetch<{ user: AuthUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      setUser(data.user);
      router.push("/admin");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid admin credentials";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAdmin = async () => {
    setError("");
    setDemoLoading(true);
    try {
      const data = await apiFetch<{ user: AuthUser; token?: string }>("/api/auth/demo", {
        method: "POST",
        body: JSON.stringify({ role: "admin" }),
      });
      if (data?.token) setClientAuthToken(data.token);
      if (data?.user) setUser(data.user);
      toast.success("Entered Admin Demo Mode");
      router.push("/admin");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Admin demo mode unavailable";
      setError(msg);
      toast.error(msg);
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <AuthShell
      icon={<ShieldCheck className="h-6 w-6" />}
      badge="Restricted Portal"
      title="Admin Console Sign In"
      subtitle="Authorized platform administrators only."
      footer={
        <Link href="/login" className="font-semibold text-[#68739B] hover:text-[#111B55]">
          Candidate Sign In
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
          label="Admin Email"
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@careersphereai.com"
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
          placeholder="Enter password"
          icon={<Lock className="h-4 w-4" />}
          required
        />
        <Button type="submit" fullWidth size="lg" loading={loading} disabled={demoLoading}>
          <span>Sign In to Admin Portal</span>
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
        onClick={handleDemoAdmin}
      >
        <Sparkles className="h-4 w-4" />
        <span>Enter Demo Admin Console</span>
      </Button>
    </AuthShell>
  );
}

export default AdminLogin;
