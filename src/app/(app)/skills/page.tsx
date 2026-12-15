import type { Metadata } from "next";
import { Suspense } from "react";
import SkillEngine from "@/features/workspace/SkillEngine/index";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const metadata: Metadata = {
  title: "Skill Engine - CareerSphereAI",
  description:
    "Analyze skill gaps, take adaptive domain assessments, and explore targeted learning roadmaps.",
};

export default function Page() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading Skill Engine…" />}>
      <SkillEngine />
    </Suspense>
  );
}
