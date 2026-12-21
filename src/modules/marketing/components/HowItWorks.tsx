"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, RefreshCw } from "lucide-react";
import { SectionHeading, easeOut } from "@/modules/marketing/components/SectionHeading";
import { BENTO_CARD_CLASS, BENTO_GRID_CLASS, BENTO_SHELL } from "@/modules/marketing/data/site";
import { cn } from "@/lib/cn";

/**
 * Screen 1 on /how-it-works.
 *
 * Distinct from the landing page's 3-step summary: this component frames
 * preparation as a continuous readiness LOOP (assess → drill → score →
 * reassess) with the mechanics that keep it honest.
 */
const LOOP_STAGES = [
  {
    numClass: "bg-[#2563EB]",
    title: "Assess",
    desc: "Every cycle starts with verified input — an ATS scan of your latest resume, a timed aptitude set, or a 30-mark skill test. Nothing is self-reported.",
    href: "/features/resume-builder",
    cta: "See the ATS pipeline",
  },
  {
    numClass: "bg-[#6D28D9]",
    title: "Drill",
    desc: "The platform converts your weakest signals into targeted practice: ranked roadmap topics, 15-minute AI interview loops, and 2–5 minute speaking drills with Sphere coaching in between.",
    href: "/features/mock-interview",
    cta: "Inspect AI drills",
  },
  {
    numClass: "bg-[#8B5CF6]",
    title: "Score",
    desc: "Results write straight into your CareerScore™ pillars (50% Skill + 50% averaged ATS, Communication, Aptitude), so progress is a number you can defend — not a feeling.",
    href: "/features/career-score",
    cta: "Read the score formula",
  },
  {
    numClass: "bg-[#16A34A]",
    title: "Reassess",
    desc: "Each loop ends where the next begins: re-scan the rewritten resume, retake the weak topic, and watch the same dashboard confirm the gain before you move on.",
    href: "/how-it-works#stage-breakdown",
    cta: "See stage artifacts",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="flex min-h-[80vh] w-full scroll-mt-24 flex-col justify-center overflow-x-hidden py-16 lg:py-24"
    >
      <div className={BENTO_SHELL}>
        <SectionHeading
          badge="The Continuous Readiness Loop"
          as="h1"
          title="How does CareerSphereAI turn practice into"
          highlight="verified readiness?"
          subtitle="CareerSphereAI runs preparation as a loop, not a checklist: assess real inputs, drill the measured gaps, score the results into your CareerScore™, and reassess — until the dashboard itself says you're interview-ready."
        />

        <div className="relative mt-10">
          <ol className={cn(BENTO_GRID_CLASS, "relative grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-4")}>
            {LOOP_STAGES.map((step, i) => (
              <motion.li
                key={step.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05, duration: 0.4, ease: easeOut }}
                className={cn(BENTO_CARD_CLASS, "relative min-w-0 p-6")}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-xs font-extrabold text-white",
                        step.numClass,
                      )}
                    >
                      0{i + 1}
                    </span>
                    <RefreshCw
                      className={cn(
                        "h-4 w-4 text-[#94A3B8]",
                        i === LOOP_STAGES.length - 1 && "text-[#16A34A]",
                      )}
                      aria-hidden
                    />
                  </div>

                  <h3 className="mt-4 text-lg font-extrabold text-[#11183F]">
                    {i + 1}. {step.title}
                  </h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#64748B]">
                    {step.desc}
                  </p>
                </div>

                <Link
                  href={step.href}
                  className="mt-5 inline-flex items-center gap-1.5 border-t border-[#EEF2FF] pt-3.5 text-xs font-bold text-[#2563EB] hover:underline"
                >
                  {step.cta} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </motion.li>
            ))}
          </ol>
        </div>

        <div className="mt-7 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#C7D9FF] bg-[#EFF6FF] px-4 py-1.5 text-xs font-bold text-[#2563EB]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden />
            Real-time sync across ATS Scanner, Skill Engine, Aptitude, Interviews &amp; CareerScore™
          </span>
        </div>
      </div>
    </section>
  );
}

export default HowItWorks;
