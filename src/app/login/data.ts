import { Zap, Brain, Briefcase, Mic } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface LoginFeature {
  icon: LucideIcon;
  text: string;
}

/** Real product capabilities - no invented accuracy claims. */
export const LOGIN_FEATURES: LoginFeature[] = [
  { icon: Zap, text: "AI resume builder with live ATS scoring" },
  { icon: Brain, text: "Skill gap analysis & learning roadmaps" },
  { icon: Mic, text: "Real-time interview practice & feedback" },
  { icon: Briefcase, text: "Job matching built on your actual profile" },
];
