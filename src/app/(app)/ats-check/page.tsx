import type { Metadata } from "next";
import { Suspense } from "react";
import { AtsCheckContainer } from "@/features/ats/components/AtsCheckContainer";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const metadata: Metadata = {
  title: "AI ATS Resume Analyzer - CareerSphereAI",
  description:
    "Comprehensive parser compatibility scoring, keyword gap diagnostics, and role alignment benchmarking.",
};

export default function AtsCheckPage() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading ATS Resume Analyzer…" />}>
      <AtsCheckContainer />
    </Suspense>
  );
}
