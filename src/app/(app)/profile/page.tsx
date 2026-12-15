"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export default function ProfileRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/settings?tab=profile");
  }, [router]);

  return <GlobalLoader variant="page" label="Loading profile..." />;
}

