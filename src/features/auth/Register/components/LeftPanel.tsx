"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, ChevronLeft, Sparkles } from "lucide-react";
import AuthBrand from "@/components/shared/auth/AuthBrand";
import { PERKS } from "@/features/auth/Register/components/registerData";

export default function LeftPanel() {
  return (
    <div className="relative hidden overflow-hidden lg:flex lg:w-[45%] lg:border-r lg:border-[#E2E8F0] bg-[linear-gradient(135deg,#EFF6FF_0%,#F5F7FF_48%,#F3EFFF_100%)]">
      <div className="relative z-10 flex w-full flex-col justify-center p-12">
        <div className="mb-10 flex items-center justify-between">
          <AuthBrand homeLink />
          <Link
            href="/"
            className="flex items-center gap-1 text-xs text-[#64748B] font-semibold transition-colors hover:text-[#2563EB]"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> Home
          </Link>
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-extrabold leading-tight tracking-tight text-[#11183F]"
        >
          Your next career
          <br />
          move starts{" "}
          <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
            now
          </span>
          .
        </motion.h1>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#64748B] font-medium">
          Free forever for core features. No credit card required, setup in under 2 minutes.
        </p>

        <div className="mt-8 space-y-3.5 border-t border-[#C7D9FF]/80 pt-7">
          {PERKS.map((perk, i) => (
            <motion.div
              key={perk}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12 + i * 0.06 }}
              className="flex items-center gap-3"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#16A34A]/10 border border-[#16A34A]/25 text-[#16A34A]">
                <Check className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold text-[#1E293B]">{perk}</span>
            </motion.div>
          ))}
        </div>

        <p className="mt-8 flex items-center gap-2 text-xs font-bold text-[#6D28D9]">
          <Sparkles className="h-4 w-4 text-[#8B5CF6]" /> Track your real CareerScore™ right after verification.
        </p>
      </div>
    </div>
  );
}
