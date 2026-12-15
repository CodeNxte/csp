import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FeaturePageTemplate from "@/features/marketing/components/FeaturePageTemplate";
import { getFeatureBySlug } from "@/features/marketing/data/features";

export const metadata: Metadata = {
  title: "AI Video & Resume Interviews - Interview Studio | CareerSphereAI",
  description:
    "Practice role-based mock interviews and resume-grounded video interviews with audio/video interaction, follow-ups, question bank practice, and consolidated evaluation reports.",
  alternates: { canonical: "/features/mock-interview" },
  openGraph: {
    title: "AI Video & Resume Interviews - CareerSphereAI",
    description:
      "Practice role-based mock interviews and resume-grounded video interviews with audio/video interaction, follow-ups, question bank practice, and consolidated evaluation reports.",
    url: "/features/mock-interview",
    type: "website",
  },
};

export default function Page() {
  const feature = getFeatureBySlug("mock-interview");
  if (!feature) notFound();
  return <FeaturePageTemplate feature={feature} />;
}
