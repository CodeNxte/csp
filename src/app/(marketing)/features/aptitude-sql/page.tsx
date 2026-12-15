import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FeaturePageTemplate from "@/features/marketing/components/FeaturePageTemplate";
import { getFeatureBySlug } from "@/features/marketing/data/features";

export const metadata: Metadata = {
  title: "Aptitude Tests - Quantitative, Logical & Verbal Prep | CareerSphereAI",
  description:
    "Practice timed Quantitative Aptitude, Logical Reasoning, and Verbal Ability tests across Basic, Intermediate, and Advanced levels with topic analytics and attempt history.",
  alternates: { canonical: "/features/aptitude-sql" },
  openGraph: {
    title: "Aptitude Tests - CareerSphereAI",
    description:
      "Practice timed Quantitative Aptitude, Logical Reasoning, and Verbal Ability tests across Basic, Intermediate, and Advanced levels with topic analytics and attempt history.",
    url: "/features/aptitude-sql",
    type: "website",
  },
};

export default function Page() {
  const feature = getFeatureBySlug("aptitude-sql");
  if (!feature) notFound();
  return <FeaturePageTemplate feature={feature} />;
}
