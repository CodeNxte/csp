"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Localized workspace error boundary.
 *
 * Catches unhandled render errors within any `(app)/*` workspace route without
 * unmounting the persistent `<AppShell>` chrome (Sidebar, Topbar, and AI Mentor).
 */
export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to console in development
    console.error("[WorkspaceError]", error);
  }, [error]);

  return (
    <div className="flex w-full flex-1 items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-lg rounded-[20px] border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 text-center shadow-card">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 border border-red-200 text-[#DC2626]">
          <AlertTriangle className="h-7 w-7" aria-hidden />
        </div>

        <h2 className="text-xl font-bold tracking-tight text-[#11183F]">
          Module temporarily unavailable
        </h2>

        <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
          {error.message || "An unexpected error occurred while loading this section."}
        </p>

        {error.digest && (
          <p className="mt-2 text-xs text-[#94A3B8] font-mono">
            Error ID: {error.digest}
          </p>
        )}

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            onClick={reset}
            variant="gradient"
            className="w-full sm:w-auto"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Try again
          </Button>

          <Link href="/dashboard" className="w-full sm:w-auto">
            <Button
              variant="secondary"
              className="w-full sm:w-auto"
            >
              <Home className="h-4 w-4 mr-2" />
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
