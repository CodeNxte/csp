"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail, Lock, User, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch } from "@/lib/http";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [targetRole, setTargetRole] = useState("Full Stack Developer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          target_role: targetRole.trim() || "Full Stack Developer",
        }),
      });
      toast.success("Verification code sent to your email!");
      router.push(`/verify-otp?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not register account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <img src="/Logo.png" alt="CareerSphereAI logo" className="h-11 w-11 rounded-2xl object-contain shadow-xs bg-white p-1" />
            <span className="text-xl font-extrabold text-[#111B55]">
              Career<span className="text-brand-gradient">SphereAI</span>
            </span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111B55]">Create your account</h1>
          <p className="text-sm text-[#475280]">Start tracking your skills, ATS score, and interview readiness.</p>
        </div>

        <div className="rounded-[26px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-8 shadow-soft-lg space-y-4">
          {error && (
            <div className="rounded-xl border border-[#EF476F]/30 bg-[#EF476F]/10 px-4 py-3 text-xs font-semibold text-[#C82952]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              icon={<User className="h-4 w-4" />}
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              icon={<Mail className="h-4 w-4" />}
              required
            />
            <Input
              label="Target Role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Full Stack Developer"
              icon={<Briefcase className="h-4 w-4" />}
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              icon={<Lock className="h-4 w-4" />}
              required
            />
            <Button type="submit" fullWidth size="lg" loading={loading}>
              <span>Create Account</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-[#68739B]">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-[#3185F6] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
