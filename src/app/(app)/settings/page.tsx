import { Suspense } from "react";
import SettingsPage from "@/modules/settings";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export default function Page() {
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading page…" />}>
      <SettingsPage />
    </Suspense>
  );
}
