import type { Metadata } from "next";
import { Suspense } from "react";
import { DailyChallengeContainer } from "@/features/daily-challenge/components/DailyChallengeContainer";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const metadata: Metadata = {
  title: "Daily Challenge - CareerSphereAI",
  description: "Complete one challenge a day. Days unlock sequentially in a 30-day cycle.",
};

export default function DailyChallengePage() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading Daily Challenge…" />}>
      <DailyChallengeContainer />
    </Suspense>
  );
}
