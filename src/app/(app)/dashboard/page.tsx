import type { Metadata } from "next";
import DashboardOverview from "@/features/workspace/Dashboard/components/DashboardOverview";

export const metadata: Metadata = {
  title: "Dashboard - CareerSphereAI",
  description:
    "Monitor your career readiness score, skill roadmaps, and interview practice metrics.",
};

export default function Page() {
  return <DashboardOverview />;
}
