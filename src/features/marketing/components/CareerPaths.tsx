"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Layers, Monitor, Server, BarChart3, Code2, Coffee, Palette, ShieldCheck, Cloud, BrainCircuit,
  ArrowRight, type LucideIcon,
} from "lucide-react";
import { SectionHeading, easeOut } from "@/features/marketing/components/SectionHeading";
import { CAREER_PATHS } from "@/features/marketing/data/career-paths";
import { BENTO_SHELL } from "@/features/marketing/data/site";

const ICONS: Record<string, LucideIcon> = {
  layers: Layers,
  monitor: Monitor,
  server: Server,
  chart: BarChart3,
  code: Code2,
  coffee: Coffee,
  palette: Palette,
  shield: ShieldCheck,
  cloud: Cloud,
  brain: BrainCircuit,
};

/**
 * Full-width edge-to-edge Career Paths matrix reused by / and /career-paths.
 */
export function CareerPaths({ compact = false }: { compact?: boolean }) {
  const visible = compact ? CAREER_PATHS.slice(0, 10) : CAREER_PATHS;
  return (
    <section id="career-paths" className="flex min-h-[80vh] w-full flex-col justify-center py-16 lg:py-24">
      <div className={BENTO_SHELL}>
        {compact && (
          <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              badge="Role Catalog Matrix"
              title="Pick a career track."
              highlight="Unlock role-matched roadmaps."
              subtitle="Every track maps directly to Skill Engine roadmaps, gap diagnostics, and interview question banks."
            />
            <Link
              href="/career-paths"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] border border-[#C7D9FF] bg-white px-4 py-2 text-xs font-bold text-[#2563EB] shadow-card transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]"
            >
              All Career Paths <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        )}

        <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {visible.map((path, i) => {
            const Icon = ICONS[path.icon] ?? Code2;
            return (
              <motion.div
                key={path.name}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (i % 5) * 0.04, duration: 0.35, ease: easeOut }}
                className="group flex h-full min-w-0 flex-col justify-between rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-[#C7D9FF] hover:shadow-card-hover"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
                    <Icon className="h-4 w-4" aria-hidden />
                  </div>
                  <span className="rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#6D28D9]">
                    {path.group}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#11183F]">{path.name}</h3>
                {!compact && (
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B] font-medium">
                    {path.summary}
                  </p>
                )}
                <ul className="mt-2.5 flex flex-wrap gap-1" aria-label={`${path.name} key skills`}>
                  {path.skills.slice(0, compact ? 3 : 5).map((skill) => (
                    <li
                      key={skill}
                      className="rounded-[6px] border border-[#E2E8F0] bg-[#FAFBFF] px-2 py-0.5 text-[10px] font-semibold text-[#64748B]"
                    >
                      {skill}
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default CareerPaths;
