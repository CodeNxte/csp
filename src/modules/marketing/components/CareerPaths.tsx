import React from "react";
import Link from "next/link";
import { ArrowRight, Code2, Cpu, Database, Cloud, ShieldCheck, Palette } from "lucide-react";
import { BENTO_CARD_CLASS } from "@/modules/marketing/data/site";

const PATHS = [
  {
    title: "Full Stack Developer",
    category: "Web Engineering",
    skills: ["TypeScript", "React", "Node.js", "PostgreSQL", "Docker"],
    icon: Code2,
  },
  {
    title: "AI / ML Engineer",
    category: "Applied AI",
    skills: ["Python", "PyTorch", "LLMs", "RAG Pipelines", "Vector Search"],
    icon: Cpu,
  },
  {
    title: "Data Analyst",
    category: "Analytics",
    skills: ["SQL", "Python", "Statistics", "Dashboards", "Data Modeling"],
    icon: Database,
  },
  {
    title: "Cloud & DevOps Engineer",
    category: "Infrastructure",
    skills: ["AWS / GCP", "Kubernetes", "CI/CD", "Terraform", "Observability"],
    icon: Cloud,
  },
  {
    title: "Cybersecurity Analyst",
    category: "Security",
    skills: ["Network Security", "OWASP", "IAM", "Threat Modeling", "SIEM"],
    icon: ShieldCheck,
  },
  {
    title: "UI / UX Product Designer",
    category: "Design Systems",
    skills: ["Figma", "Design Tokens", "Accessibility", "Prototyping", "UX Research"],
    icon: Palette,
  },
];

export default function CareerPaths() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5">
      {PATHS.map((p) => {
        const Icon = p.icon;
        return (
          <div key={p.title} className={`${BENTO_CARD_CLASS} p-6`}>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="h-11 w-11 rounded-2xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center">
                <Icon className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-[#F0EBFF] px-3 py-1 text-xs font-bold text-[#7138E8]">
                {p.category}
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-[#111B55]">{p.title}</h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-[#E1E5F5] bg-[#F5F6FF] px-2.5 py-0.5 text-xs font-medium text-[#68739B]"
                >
                  {s}
                </span>
              ))}
            </div>
            <Link
              href="/skills"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#3185F6] hover:text-[#7138E8]"
            >
              <span>Inspect Role Roadmap</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        );
      })}
    </div>
  );
}
