"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { AuthBrand } from "@/components/shared/auth/AuthBrand";
import { LOGIN_FEATURES } from "../data";

export function HeroPanel() {
  return (
    <div className="relative hidden overflow-hidden lg:flex lg:w-[55%] bg-[linear-gradient(135deg,#EFF6FF_0%,#F5F7FF_48%,#F3EFFF_100%)]">
      <div className="relative z-10 flex w-full flex-col justify-center p-12 xl:p-16">
        <div className="mb-10 flex items-center justify-between">
          <AuthBrand homeLink />
          <Link
            href="/"
            className="flex items-center gap-1 text-xs text-[#64748B] font-semibold transition-colors hover:text-[#2563EB]"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> Back to home
          </Link>
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D28D9]">Welcome back</p>
          <h1 className="mt-2 text-4xl font-extrabold leading-tight tracking-tight text-[#11183F]">
            Your career
            <br />
            transformation
            <br />
            continues{" "}
            <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
              here
            </span>
            .
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#64748B] font-medium">
            Pick up where you left off. Your personalized roadmap, resume scores, and interview prep — all in one place.
          </p>
        </motion.div>

        <div className="mt-8 space-y-3.5 border-t border-[#C7D9FF]/80 pt-6">
          {LOGIN_FEATURES.map((feat, i) => (
            <motion.div
              key={feat.text}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12 + i * 0.06 }}
              className="flex items-center gap-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white border border-[#C7D9FF] text-[#2563EB] shadow-card">
                <feat.icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="text-sm font-semibold text-[#1E293B]">{feat.text}</span>
            </motion.div>
          ))}
        </div>

        <p className="mt-8 text-xs font-semibold text-[#64748B]">
          Free Forever starter tier · No credit card required
        </p>
      </div>
    </div>
  );
}

export default HeroPanel;
