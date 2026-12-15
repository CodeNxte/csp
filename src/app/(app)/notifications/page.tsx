import type { Metadata } from "next";
import { Suspense } from "react";
import NotificationsPage from "@/features/system/NotificationsPage/index";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const metadata: Metadata = {
  title: "Notifications - CareerSphereAI",
  description: "Stay updated on your assessments, streak progress, and career milestones.",
};

export default function Page() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading Notifications…" />}>
      <NotificationsPage />
    </Suspense>
  );
}
