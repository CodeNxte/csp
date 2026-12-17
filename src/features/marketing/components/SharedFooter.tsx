import React from "react";
import Link from "next/link";
import { PRODUCT_FACTS } from "@/features/marketing/data/site";

export default function SharedFooter() {
  return (
    <footer className="border-t border-[#E1E5F5] bg-white">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-2.5">
              <img src="/Logo.png" alt="CareerSphereAI logo" className="h-8 w-8 rounded-lg object-contain" />
              <span className="text-base font-extrabold text-[#111B55]">CareerSphereAI</span>
            </Link>
            <p className="text-xs sm:text-sm text-[#68739B] leading-relaxed">
              Structured career readiness telemetry, ATS resume optimization, Skill Engine assessments, and AI interview coaching.
            </p>
            <p className="text-xs text-[#68739B]">
              Operated by {PRODUCT_FACTS.operatorName}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111B55] mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-[#68739B]">
              <li><Link href="/features" className="hover:text-[#3185F6]">All Features</Link></li>
              <li><Link href="/features/career-score" className="hover:text-[#3185F6]">CareerScore™</Link></li>
              <li><Link href="/features/skill-gap-analysis" className="hover:text-[#3185F6]">Skill Engine</Link></li>
              <li><Link href="/features/resume-builder" className="hover:text-[#3185F6]">ATS Resume Scanner</Link></li>
              <li><Link href="/features/mock-interview" className="hover:text-[#3185F6]">Interview Studio</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111B55] mb-3">Resources</h3>
            <ul className="space-y-2 text-sm text-[#68739B]">
              <li><Link href="/how-it-works" className="hover:text-[#3185F6]">How It Works</Link></li>
              <li><Link href="/career-paths" className="hover:text-[#3185F6]">Career Paths</Link></li>
              <li><Link href="/pricing" className="hover:text-[#3185F6]">Pricing</Link></li>
              <li><Link href="/faq" className="hover:text-[#3185F6]">FAQ</Link></li>
              <li><Link href="/about" className="hover:text-[#3185F6]">About</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111B55] mb-3">Legal & Support</h3>
            <ul className="space-y-2 text-sm text-[#68739B]">
              <li><Link href="/privacy-policy" className="hover:text-[#3185F6]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#3185F6]">Terms & Conditions</Link></li>
              <li><Link href="/refund-policy" className="hover:text-[#3185F6]">Refund Policy</Link></li>
              <li><Link href="/cookie-policy" className="hover:text-[#3185F6]">Cookie Policy</Link></li>
              <li><Link href="/contact" className="hover:text-[#3185F6]">Contact Support</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E1E5F5] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#68739B]">
          <p>© {new Date().getFullYear()} {PRODUCT_FACTS.operatorName}. All rights reserved.</p>
          <p>{PRODUCT_FACTS.productHost}</p>
        </div>
      </div>
    </footer>
  );
}
