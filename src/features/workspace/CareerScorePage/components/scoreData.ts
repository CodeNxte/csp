"use client";
import {
  Brain,
  FileText,
  Mic,
  Target,
  type LucideIcon,
} from "lucide-react";

export interface CategoryColor {
  color: string;
  bg: string;
  border: string;
  label: string;
}

/** Executive Precision Bento palette: #2563EB (Skill), #2563EB (Supporting pillars). */
export const categoryColors: Record<string, CategoryColor> = {
  skillScore:            { color: "#2563EB", bg: "rgba(29,78,216,0.08)",  border: "rgba(29,78,216,0.25)",  label: "accent" },
  resumeScore:           { color: "#2563EB", bg: "rgba(107,33,168,0.08)", border: "rgba(107,33,168,0.25)", label: "xp" },
  communicationScore:    { color: "#2563EB", bg: "rgba(107,33,168,0.08)", border: "rgba(107,33,168,0.25)", label: "xp" },
  aptitudeScore:         { color: "#2563EB", bg: "rgba(107,33,168,0.08)", border: "rgba(107,33,168,0.25)", label: "xp" },
  "skill score":         { color: "#2563EB", bg: "rgba(29,78,216,0.08)",  border: "rgba(29,78,216,0.25)",  label: "accent" },
  "resume ats score":    { color: "#2563EB", bg: "rgba(107,33,168,0.08)", border: "rgba(107,33,168,0.25)", label: "xp" },
  "communication score": { color: "#2563EB", bg: "rgba(107,33,168,0.08)", border: "rgba(107,33,168,0.25)", label: "xp" },
  "aptitude score":      { color: "#2563EB", bg: "rgba(107,33,168,0.08)", border: "rgba(107,33,168,0.25)", label: "xp" },
};

export interface ScoreBreakdownItem {
  key: string;
  label: string;
  /** Populated at runtime from the /api/performance breakdown. */
  value: number;
  weight: string;
  color: string;
  path: string;
  icon: LucideIcon;
}

/** The Strict 4 Pillars: 50% Skill Score + 50% Other Three Combined (ATS + Communication + Aptitude) */
export const breakdownList: ScoreBreakdownItem[] = [
  { key: "skillScore",         label: "Skill Score",         value: 0, weight: "50% Weight",   color: "#2563EB", path: "/skills",   icon: Brain },
  { key: "resumeScore",        label: "Resume ATS Score",    value: 0, weight: "16.7% Weight", color: "#2563EB", path: "/resume",   icon: FileText },
  { key: "communicationScore", label: "Communication Score", value: 0, weight: "16.7% Weight", color: "#2563EB", path: "/voice",    icon: Mic },
  { key: "aptitudeScore",      label: "Aptitude Score",      value: 0, weight: "16.7% Weight", color: "#2563EB", path: "/aptitude", icon: Target },
];

export interface QuickAction {
  key: string;
  label: string;
  icon: LucideIcon;
  path: string;
  color: string;
  bg: string;
}

export const quickActions: QuickAction[] = [
  { key: "skills",        label: "Practice Skill Tests",    icon: Brain,    path: "/skills",   color: "text-[#2563EB]", bg: "bg-[#EFF6FF]" },
  { key: "resume",        label: "Improve Resume ATS",      icon: FileText, path: "/resume",   color: "text-[#2563EB]", bg: "bg-[#F3E8FF]" },
  { key: "communication", label: "5-Min Speaking Scenario", icon: Mic,      path: "/voice",    color: "text-[#2563EB]", bg: "bg-[#F3E8FF]" },
  { key: "aptitude",      label: "Take Aptitude Test",      icon: Target,   path: "/aptitude", color: "text-[#2563EB]", bg: "bg-[#F3E8FF]" },
];
