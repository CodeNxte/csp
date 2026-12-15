import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FeaturePageTemplate from "@/features/marketing/components/FeaturePageTemplate";
import { getFeatureBySlug } from "@/features/marketing/data/features";

export const metadata: Metadata = {
  title: "Voice, Vocabulary & Speed Drill Pronunciation Practice | CareerSphereAI",
  description:
    "Improve spoken English, pronunciation, pacing, and interview delivery with Gemini Live speaking sessions, Speaking Mock scenarios, Vocabulary roadmaps, and Speed Drills.",
  alternates: { canonical: "/features/voice-practice" },
  openGraph: {
    title: "Voice, Vocabulary & Speed Drill Pronunciation Practice - CareerSphereAI",
    description:
      "Improve spoken English, pronunciation, pacing, and interview delivery with Gemini Live speaking sessions, Speaking Mock scenarios, Vocabulary roadmaps, and Speed Drills.",
    url: "/features/voice-practice",
    type: "website",
  },
};

export default function Page() {
  const feature = getFeatureBySlug("voice-practice");
  if (!feature) notFound();
  return <FeaturePageTemplate feature={feature} />;
}
