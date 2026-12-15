"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail } from "lucide-react";
import toast from "react-hot-toast";
import { CanvasBackdrop } from "@/features/marketing/components/CanvasBackdrop";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("suresh@careersphere.ai");
  const [password, setPassword] = useState("••••••••••••");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Welcome back to CareerSphereAI!");
    router.push("/dashboard");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <CanvasBackdrop />
      <div className="cs-frosted-card w-full max-w-md p-7 sm:p-9">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/Logo.png" alt="CareerSphereAI" className="h-14 w-14 object-contain" />
            <span className="text-xl font-extrabold text-[#11183F]">
              CareerSphere<span className="bg-gradient-to-r from-[#3B82F6] to-[#C026D3] bg-clip-text text-transparent">AI</span>
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-[#11183F]">Welcome Back</h1>
          <p className="mt-1 text-xs text-[#4B5578]">
            Sign in to continue tracking your CareerScore™ and practice streak.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Email Address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7599]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-full border border-[#DCE4FF] bg-white py-2.5 pl-11 pr-4 text-sm text-[#11183F] outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7599]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-full border border-[#DCE4FF] bg-white py-2.5 pl-11 pr-4 text-sm text-[#11183F] outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>
          <Button type="submit" variant="gradient" className="w-full" iconRight={<ArrowRight className="h-4 w-4" />}>
            Sign In to Workspace
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#4B5578]">
          New to CareerSphereAI?{" "}
          <Link href="/register" className="font-bold text-[#4F46E5] hover:underline">
            Create free account
          </Link>
        </p>
      </div>
    </div>
  );
}
