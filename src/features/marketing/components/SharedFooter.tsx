import React from "react";
import Link from "next/link";
import { PRODUCT_FACTS } from "@/features/marketing/data/site";

export default function SharedFooter() {
  return (
    <footer className="relative border-t border-white/90 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link href="/" className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/Logo.png" alt="CareerSphereAI" className="h-9 w-9 object-contain" />
              <span className="text-lg font-extrabold text-[#11183F]">
                CareerSphere<span className="bg-gradient-to-r from-[#3B82F6] to-[#C026D3] bg-clip-text text-transparent">AI</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#4B5578]">
              Your AI-powered career readiness workspace for CareerScore™ tracking, Skill Engine roadmaps, ATS diagnostics, and realistic interview simulations.
            </p>
            <p className="mt-3 text-[11px] font-semibold text-[#6B7599]">
              Operated by {PRODUCT_FACTS.operatorName} · {PRODUCT_FACTS.operatorRegion}, India
            </p>
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#11183F]">Platform</p>
            <ul className="mt-3 space-y-2 text-xs text-[#4B5578]">
              <li><Link href="/features" className="hover:text-[#4F46E5]">All Features</Link></li>
              <li><Link href="/features/career-score" className="hover:text-[#4F46E5]">CareerScore™</Link></li>
              <li><Link href="/features/skill-gap-analysis" className="hover:text-[#4F46E5]">Skill Engine</Link></li>
              <li><Link href="/features/mock-interview" className="hover:text-[#4F46E5]">Interview Studio</Link></li>
              <li><Link href="/pricing" className="hover:text-[#4F46E5]">Pricing</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#11183F]">Resources</p>
            <ul className="mt-3 space-y-2 text-xs text-[#4B5578]">
              <li><Link href="/how-it-works" className="hover:text-[#4F46E5]">How It Works</Link></li>
              <li><Link href="/career-paths" className="hover:text-[#4F46E5]">Career Paths</Link></li>
              <li><Link href="/faq" className="hover:text-[#4F46E5]">FAQ</Link></li>
              <li><Link href="/help-center" className="hover:text-[#4F46E5]">Help Center</Link></li>
              <li><Link href="/about" className="hover:text-[#4F46E5]">About & Contact</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#11183F]">Legal & Support</p>
            <ul className="mt-3 space-y-2 text-xs text-[#4B5578]">
              <li><Link href="/privacy-policy" className="hover:text-[#4F46E5]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#4F46E5]">Terms & Conditions</Link></li>
              <li><Link href="/refund-policy" className="hover:text-[#4F46E5]">Refund Policy</Link></li>
              <li><Link href="/cookie-policy" className="hover:text-[#4F46E5]">Cookie Policy</Link></li>
              <li><Link href="/disclaimer" className="hover:text-[#4F46E5]">Disclaimer</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6ECFF] pt-6 text-xs text-[#6B7599]">
          <p>© {new Date().getFullYear()} {PRODUCT_FACTS.productName}. All rights reserved.</p>
          <p>Support: {PRODUCT_FACTS.supportEmail}</p>
        </div>
      </div>
    </footer>
  );
}
