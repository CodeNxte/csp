import type { Metadata } from "next";
import { Suspense } from "react";
import ResumeWorkbench from "@/features/workspace/ResumeWorkbench";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const metadata: Metadata = {
  title: "Resume & ATS Workbench - CareerSphereAI",
  description:
    "Analyze your PDF, DOCX, or TXT resume with the Dual-Mode ATS Resume Scanner, draft metric-driven bullets, and rehearse resume interviews.",
};

export default function ResumePage() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading Resume Workbench…" />}>
      <ResumeWorkbench />
    </Suspense>
  );
}
