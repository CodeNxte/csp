import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FeaturePageTemplate from "@/features/marketing/components/FeaturePageTemplate";
import { getFeatureBySlug } from "@/features/marketing/data/features";

export const metadata: Metadata = {
  title: "Skill Engine Roadmaps & Gap Analysis | CareerSphereAI",
  description:
    "Benchmark your skills with 30-mark skill tests and 50-mark Final Exams, analyze gaps against target roles, and progress through multi-stage Skill Engine roadmaps.",
  alternates: { canonical: "/features/skill-gap-analysis" },
  openGraph: {
    title: "Skill Engine Roadmaps - CareerSphereAI",
    description:
      "Benchmark your skills with 30-mark skill tests and 50-mark Final Exams, analyze gaps against target roles, and progress through multi-stage Skill Engine roadmaps.",
    url: "/features/skill-gap-analysis",
    type: "website",
  },
};

export default function Page() {
  const feature = getFeatureBySlug("skill-gap-analysis");
  if (!feature) notFound();
  return <FeaturePageTemplate feature={feature} />;
}
