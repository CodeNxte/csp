import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FeaturePageTemplate from "@/features/marketing/components/FeaturePageTemplate";
import { getFeatureBySlug } from "@/features/marketing/data/features";

export const metadata: Metadata = {
  title: "ATS Resume Scanner - Dual-Mode Resume Check | CareerSphereAI",
  description:
    "Upload your PDF, DOCX, or TXT resume (up to 10 MB) for General and Role-Based ATS checks, extracted-text inspection, keyword alignment, and scan history.",
  alternates: { canonical: "/features/resume-builder" },
  openGraph: {
    title: "ATS Resume Scanner - CareerSphereAI",
    description:
      "Upload your PDF, DOCX, or TXT resume (up to 10 MB) for General and Role-Based ATS checks, extracted-text inspection, keyword alignment, and scan history.",
    url: "/features/resume-builder",
    type: "website",
  },
};

export default function Page() {
  const feature = getFeatureBySlug("resume-builder");
  if (!feature) notFound();
  return <FeaturePageTemplate feature={feature} />;
}
