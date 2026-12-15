"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft, MailCheck, Timer, ShieldCheck } from "lucide-react";
import AuthBrand from "@/components/shared/auth/AuthBrand";

const checklist = [
  {
    icon: MailCheck,
    title: "Code sent to your inbox",
    text: "A 6-digit code is on its way — it usually arrives within a minute.",
  },
  {
    icon: Timer,
    title: "Expires in 10 minutes",
    text: "Codes are single-use. Ask for a fresh one any time it lapses.",
  },
  {
    icon: ShieldCheck,
    title: "Never share your code",
    text: "CareerSphereAI will never call or message you asking for it.",
  },
];

export default function HeroPanel() {
  return (
    <div className="relative hidden min-h-0 overflow-y-auto lg:flex lg:w-[55%] bg-[linear-gradient(135deg,#EFF6FF_0%,#F5F7FF_48%,#F3EFFF_100%)]">
      <div className="relative z-10 m-auto flex w-full flex-col justify-center p-8 xl:p-12">
        <div className="mb-7 flex items-center justify-between">
          <AuthBrand homeLink />
          <Link
            href="/"
            className="flex items-center gap-1 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#2563EB]"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Back to home
          </Link>
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D28D9]">Almost there</p>
          <h1 className="mt-2.5 text-3xl font-extrabold leading-tight tracking-tight text-[#11183F] xl:text-4xl">
            One last step to
            <br />
            unlock your{" "}
            <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
              career copilot
            </span>
            .
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#64748B] font-medium">
            Confirm your email and we&apos;ll take you straight to your dashboard.
          </p>
        </motion.div>

        <div className="mt-6 max-w-sm space-y-3 border-t border-[#C7D9FF]/80 pt-5">
          {checklist.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.06 }}
              className="flex items-start gap-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white border border-[#C7D9FF] text-[#2563EB] shadow-card">
                <item.icon className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-[#11183F]">{item.title}</span>
                <span className="block text-xs leading-relaxed text-[#64748B]">{item.text}</span>
              </span>
            </motion.div>
          ))}
        </div>

        <p className="mt-6 text-xs font-semibold text-[#64748B]">
          Free Forever starter tier · No credit card required
        </p>
      </div>
    </div>
  );
}
