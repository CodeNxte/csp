import type { Metadata } from "next";
import { Suspense } from "react";
import InterviewStudio from "@/features/workspace/InterviewStudio/index";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const metadata: Metadata = {
  title: "AI Video & Resume Interviews - CareerSphereAI",
  description:
    "Practice behavioral, technical, and system design interviews with AI feedback and realistic audio-video simulation.",
};

export default function InterviewsPage() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading Interview Studio…" />}>
      <InterviewStudio />
    </Suspense>
  );
}
