import { Suspense } from "react";
import ResetPassword from "@/features/auth/ResetPassword/index";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export default function Page() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading page…" />}>
      <ResetPassword />
    </Suspense>
  );
}
