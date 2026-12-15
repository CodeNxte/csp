import type { Metadata } from "next";
import { Suspense } from "react";
import VoicePractice from "@/features/workspace/VoicePractice/index";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const metadata: Metadata = {
  title: "Voice Practice - CareerSphereAI",
  description:
    "Sharpen clarity, confidence, and delivery with structured speaking drills, vocabulary, and grammar feedback.",
};

export default function VoicePracticePage() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading Voice Practice…" />}>
      <VoicePractice />
    </Suspense>
  );
}
