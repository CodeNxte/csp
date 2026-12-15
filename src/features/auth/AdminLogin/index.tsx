"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, Mail, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { CanvasBackdrop } from "@/features/marketing/components/CanvasBackdrop";
import { Button } from "@/components/ui/Button";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@careersphere.ai");
  const [password, setPassword] = useState("••••••••••••");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Admin session verified.");
    router.push("/admin");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <CanvasBackdrop />
      <div className="cs-frosted-card w-full max-w-md p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#C026D3] text-white shadow-md">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#11183F]">Admin Console Access</h1>
          <p className="mt-1 text-xs text-[#4B5578]">
            Sign in with authorized CareerSphereAI operator credentials.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Operator Email</label>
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
            <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Security Passkey</label>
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
            Enter Admin Console
          </Button>
        </form>
      </div>
    </div>
  );
}
