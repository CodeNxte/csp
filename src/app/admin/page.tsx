"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

const AdminDashboard = dynamic(
  () => import("@/features/admin/AdminDashboard/index"),
  { ssr: false }
);

export default function Page() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading page…" />}>
      <AdminDashboard />
    </Suspense>
  );
}
