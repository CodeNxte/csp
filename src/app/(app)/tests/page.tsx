import type { Metadata } from "next";
import { Suspense } from "react";
import AptitudePage from "@/features/workspace/AptitudePage/index";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const metadata: Metadata = {
  title: "Aptitude & Mock Tests - CareerSphereAI",
  description:
    "Practice quantitative, logical, and verbal aptitude tests with instant AI grading and solution breakdowns.",
};

export default function TestsPage() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading Tests…" />}>
      <AptitudePage />
    </Suspense>
  );
}
