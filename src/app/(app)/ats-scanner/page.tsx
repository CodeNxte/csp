import type { Metadata } from "next";
import { Suspense } from "react";
import { AtsCheckContainer } from "@/features/ats/components/AtsCheckContainer";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const metadata: Metadata = {
  title: "ATS Resume Scanner - CareerSphereAI",
  description:
    "Comprehensive parser compatibility scoring, keyword gap diagnostics, and role alignment benchmarking.",
};

export default function AtsScannerPage() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading ATS Resume Scanner…" />}>
      <AtsCheckContainer />
    </Suspense>
  );
}
