import React from "react";
import Link from "next/link";
import { ArrowRight, Code2, Cpu, Database, Layout, Server, ShieldCheck } from "lucide-react";
import { BENTO_CARD_CLASS } from "@/features/marketing/data/site";

const TRACKS = [
  {
    icon: Code2,
    title: "Full Stack Developer",
    skills: ["React & Next.js", "TypeScript", "Node.js", "PostgreSQL", "System Design"],
    summary: "End-to-end web engineering roadmap with ATS role benchmarks and full-stack mock loops.",
  },
  {
    icon: Layout,
    title: "Frontend Engineer",
    skills: ["React 19", "Tailwind CSS", "Performance", "Accessibility", "Testing"],
    summary: "Master UI architecture, state management, browser rendering, and frontend live coding.",
  },
  {
    icon: Server,
    title: "Backend & API Architect",
    skills: ["Node.js / Go", "SQL Optimization", "Redis", "Auth & Security", "Microservices"],
    summary: "Deep dive into scalable services, indexing strategies, and system design interviews.",
  },
  {
    icon: Cpu,
    title: "AI / ML Engineer",
    skills: ["Python", "LLMs & RAG", "Evaluation Rubrics", "Vector DBs", "MLOps"],
    summary: "Structured evaluation-first AI engineering path with applied model deployment drills.",
  },
  {
    icon: Database,
    title: "Data & SQL Analyst",
    skills: ["Advanced SQL", "Analytics", "Statistics", "Dashboards", "Python"],
    summary: "Quantitative aptitude, complex SQL query sets, and business case communication.",
  },
  {
    icon: ShieldCheck,
    title: "Cloud & DevOps Engineer",
    skills: ["Docker", "Kubernetes", "CI/CD", "Observability", "Linux"],
    summary: "Production reliability, infrastructure automation, and incident-response STAR prep.",
  },
];

export default function CareerPaths() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {TRACKS.map((track) => {
        const Icon = track.icon;
        return (
          <div key={track.title} className={`${BENTO_CARD_CLASS} flex flex-col justify-between p-6`}>
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-sm">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-[#11183F]">{track.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B5578]">{track.summary}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {track.skills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-bold text-[#4F46E5]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <Link
              href="/skills"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4F46E5] hover:underline"
            >
              Launch Roadmap <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        );
      })}
    </div>
  );
}
