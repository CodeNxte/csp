"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft, ShieldCheck, Lock, Users, Settings, BarChart3 } from "lucide-react";
import AuthBrand from "@/components/shared/auth/AuthBrand";

const features = [
  { icon: Users, text: "Manage users, roles and permissions" },
  { icon: BarChart3, text: "Live platform analytics & leaderboards" },
  { icon: Lock, text: "Control content, assessments & settings" },
  { icon: Settings, text: "Feature flags and global configuration" },
];

export default function AdminHeroPanel() {
  return (
    <div className="relative hidden overflow-hidden lg:flex lg:w-[55%] lg:border-r lg:border-[#E2E8F0] bg-[linear-gradient(135deg,#EFF6FF_0%,#F5F7FF_48%,#F3EFFF_100%)]">
      <div className="relative z-10 flex w-full flex-col justify-center p-12">
        <div className="mb-8 flex items-center justify-between">
          <AuthBrand homeLink />
          <Link
            href="/login"
            className="flex items-center gap-1 text-xs text-[#64748B] transition-colors hover:text-[#2563EB] font-semibold"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Back to user login
          </Link>
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3.5 py-1 text-xs font-bold text-[#6D28D9]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#8B5CF6]" />
            <span>Restricted Administrator Area</span>
          </div>
          <h1 className="mt-1 text-4xl font-extrabold leading-tight tracking-tight text-[#11183F]">
            Admin
            <br />
            Control Center
            <span className="text-[#2563EB]">.</span>
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#64748B] font-medium">
            Authorized administrators only. Manage the CareerSphereAI platform—content, users, assessments, and global settings.
          </p>
        </motion.div>

        <div className="mt-8 space-y-3.5 border-t border-[#C7D9FF]/80 pt-7">
          {features.map((feat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12 + i * 0.06 }}
              className="flex items-center gap-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white border border-[#C7D9FF] text-[#2563EB] shadow-card">
                <feat.icon className="h-4 w-4" />
              </span>
              <span className="text-sm text-[#1E293B] font-semibold">{feat.text}</span>
            </motion.div>
          ))}
        </div>

        <p className="mt-8 text-xs text-[#64748B] font-medium">
          All admin actions are permanently recorded in the immutable audit trail.
        </p>
      </div>
    </div>
  );
}
