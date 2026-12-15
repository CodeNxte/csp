import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FeaturePageTemplate from "@/features/marketing/components/FeaturePageTemplate";
import { getFeatureBySlug } from "@/features/marketing/data/features";

export const metadata: Metadata = {
  title: "CareerScore™ - 4-Pillar Job Readiness Tracking | CareerSphereAI",
  description:
    "Track your 0–100 CareerScore™ built from Skill Score (50%) and Resume ATS, Communication, and Aptitude pillars (50% combined), with weekly trends and strengths/weaknesses.",
  alternates: { canonical: "/features/career-score" },
  openGraph: {
    title: "CareerScore™ Tracking - CareerSphereAI",
    description:
      "Track your 0–100 CareerScore™ built from Skill Score (50%) and Resume ATS, Communication, and Aptitude pillars (50% combined), with weekly trends and strengths/weaknesses.",
    url: "/features/career-score",
    type: "website",
  },
};

export default function Page() {
  const feature = getFeatureBySlug("career-score");
  if (!feature) notFound();
  return <FeaturePageTemplate feature={feature} />;
}
