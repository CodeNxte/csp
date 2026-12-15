"use client";
/* Public profile is now fetched from GET /api/data/public-profile/:username */
import { FileText, Brain, Award, type LucideIcon } from "lucide-react";

export interface PublicProfileTab {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const tabs: PublicProfileTab[] = [
  { id: "resume", label: "Resume", icon: FileText },
  { id: "skills", label: "Skills", icon: Brain },
  { id: "achievements", label: "Achievements", icon: Award },
];
