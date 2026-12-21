"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

const AdminDashboard = dynamic(
  () => import("@/modules/admin"),
  { ssr: false }
);

export default function Page() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading page…" />}>
      <AdminDashboard />
    </Suspense>
  );
}
