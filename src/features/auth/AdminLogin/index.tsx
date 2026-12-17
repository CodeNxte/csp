"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Mail, Lock, ArrowRight, Sparkles } from "lucide-react";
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      toast.error(err instanceof Error ? err.message : "Invalid admin credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAdmin = async () => {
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
      toast.error(err instanceof Error ? err.message : "Admin demo mode unavailable");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6FF] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md rounded-[24px] border border-[#E1E5F5] bg-white p-6 sm:p-8 shadow-soft space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-brand-gradient text-white flex items-center justify-center">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#111B55]">Admin Console Sign In</h1>
            <p className="text-xs text-[#68739B]">Authorized platform administrators only.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Admin Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Mail className="h-4 w-4" />}
            required
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock className="h-4 w-4" />}
            required
          />
          <Button type="submit" fullWidth size="lg" loading={loading}>
            <span>Sign In to Admin Portal</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <Button
          type="button"
          variant="soft"
          fullWidth
          size="lg"
          loading={demoLoading}
          onClick={handleDemoAdmin}
        >
          <Sparkles className="h-4 w-4" />
          <span>Enter Demo Admin Console</span>
        </Button>

        <div className="text-center text-xs">
          <Link href="/login" className="text-[#68739B] hover:text-[#111B55]">
            Candidate Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
