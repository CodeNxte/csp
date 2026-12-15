import { Suspense } from "react";
import VerifyEmail from "@/features/auth/VerifyEmail/index";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export default function Page() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading page…" />}>
      <VerifyEmail />
    </Suspense>
  );
}
