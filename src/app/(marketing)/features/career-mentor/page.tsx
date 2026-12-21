import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FeaturePageTemplate from "@/modules/marketing/components/FeaturePageTemplate";
import { getFeatureBySlug } from "@/modules/marketing/data/features";

export const metadata: Metadata = {
  title: "AI Career Mentor - Profile-Grounded Guidance | CareerSphereAI",
  description:
    "Chat with Sphere, your AI Career Mentor grounded in your target role, skills, and CareerScore™—with persistent history and direct human support escalation.",
  alternates: { canonical: "/features/career-mentor" },
  openGraph: {
    title: "AI Career Mentor - CareerSphereAI",
    description:
      "Chat with Sphere, your AI Career Mentor grounded in your target role, skills, and CareerScore™—with persistent history and direct human support escalation.",
    url: "/features/career-mentor",
    type: "website",
  },
};

export default function Page() {
  const feature = getFeatureBySlug("career-mentor");
  if (!feature) notFound();
  return <FeaturePageTemplate feature={feature} />;
}
