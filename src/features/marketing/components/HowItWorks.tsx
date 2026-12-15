import React from "react";
import { Gauge, Target, FileCheck2, Video } from "lucide-react";
import { BENTO_CARD_CLASS } from "@/features/marketing/data/site";

const STEPS = [
  {
    step: "01",
    icon: Target,
    title: "Capture Your Baseline",
    desc: "Pick your target role, run an ATS scan, or take a quick Skill Engine assessment to generate your initial CareerScore™.",
  },
  {
    step: "02",
    icon: Gauge,
    title: "Close Highest-Leverage Gaps",
    desc: "Follow your personalized 4-pillar diagnostic to tackle sequential Skill Engine stages and timed Aptitude & SQL drills.",
  },
  {
    step: "03",
    icon: FileCheck2,
    title: "Optimize Resume & Content",
    desc: "Fix missing JD keywords in the live A4 Resume Builder and craft tailored outreach in AI Content Studio.",
  },
  {
    step: "04",
    icon: Video,
    title: "Simulate Live Hiring Loops",
    desc: "Run 15-minute AI Mock Interviews and Voice Practice sprints until your Communication pillar and CareerScore™ hit 85+.",
  },
];

export function HowItWorks() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.step} className={`${BENTO_CARD_CLASS} p-6`}>
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-sm">
                <Icon className="h-5 w-5" />
              </div>
              <span className="cs-tabular text-xs font-extrabold text-[#5B4CE6]">STEP {item.step}</span>
            </div>
            <h3 className="mt-4 text-base font-extrabold text-[#11183F]">{item.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4B5578]">{item.desc}</p>
          </div>
        );
      })}
    </div>
  );
}
