"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail, Lock, User, Briefcase, CheckCircle2 } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch } from "@/lib/http";
import toast from "react-hot-toast";

const ROLE_SUGGESTIONS = [
  "Full Stack Developer",
  "Frontend Engineer",
  "Backend Engineer",
  "Data Analyst",
  "AI / ML Engineer",
  "DevOps Engineer",
];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [targetRole, setTargetRole] = useState("Full Stack Developer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const passwordChecks = useMemo(
    () => [
      { label: "8+ characters", ok: password.length >= 8 },
      { label: "Letter & number", ok: /[A-Za-z]/.test(password) && /\d/.test(password) },
    ],
    [password],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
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
    <AuthShell
      showShowcase
      title="Create your account"
      subtitle="Start tracking your skills, ATS score, and interview readiness."
      showcaseTitle="Build measurable readiness from day one"
      showcaseSubtitle="Choose your target role, unlock structured skill assessments, score your resume, and practice adaptive AI interviews."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-[#3185F6] hover:underline">
            Sign in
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
          label="Full Name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Aarav Sharma"
          icon={<User className="h-4 w-4" />}
          required
        />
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
        <div className="space-y-2">
          <Input
            label="Target Role"
            name="targetRole"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="Full Stack Developer"
            icon={<Briefcase className="h-4 w-4" />}
          />
          <div className="flex flex-wrap gap-1.5">
            {ROLE_SUGGESTIONS.map((role) => {
              const active = targetRole.trim().toLowerCase() === role.toLowerCase();
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setTargetRole(role)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#3185F6] text-white"
                      : "bg-[#F5F6FF] text-[#475280] border border-[#E1E5F5] hover:border-[#3185F6]/50 hover:text-[#111B55]"
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-2">
          <Input
            label="Password"
            type="password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            icon={<Lock className="h-4 w-4" />}
            required
          />
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {passwordChecks.map((check) => (
              <span
                key={check.label}
                className={`inline-flex items-center gap-1 font-semibold ${
                  check.ok ? "text-[#16B981]" : "text-[#68739B]"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {check.label}
              </span>
            ))}
          </div>
        </div>

        <Button type="submit" fullWidth size="lg" loading={loading}>
          <span>Create Account</span>
          <ArrowRight className="h-4 w-4" />
        </Button>

        <p className="text-center text-[11px] text-[#68739B] leading-relaxed">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="font-semibold text-[#3185F6] hover:underline">
            Terms &amp; Conditions
          </Link>{" "}
          and{" "}
          <Link href="/privacy-policy" className="font-semibold text-[#3185F6] hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
    </AuthShell>
  );
}
