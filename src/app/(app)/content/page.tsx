import type { Metadata } from "next";
import ContentStudio from "@/features/builds/ContentStudio/index";

export const metadata: Metadata = {
  title: "AI Content Studio - CareerSphereAI",
  description:
    "Generate high-impact technical resumes, executive cover letters, and outreach with real-time multi-model AI.",
};

export default function ContentStudioPage() {
  return <ContentStudio />;
}
