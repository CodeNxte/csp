"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { queryClient } from "@/lib/query-client";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { useSecurityLock } from "@/hooks/useSecurityLock";
import { VoiceSettingsProvider } from "@/lib/gemini-live/VoiceSettingsContext";
import type { ReactNode } from "react";

/**
 * Client providers for the whole app.
 *
 * The QueryClient instance is shared with the Zustand stores, so
 * `authStore.logout()` -> `queryClient.clear()` drops the same cache every
 * `useQuery` reads from.
 */
export function Providers({ children }: { children: ReactNode }) {
  // Global security lock: block right-click context menu and DevTools keyboard shortcuts
  useSecurityLock();

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <VoiceSettingsProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              className:
                "!rounded-2xl !border !border-indigo-100 !bg-white/95 !backdrop-blur-md !text-[#0F172A] !text-xs !font-semibold !shadow-[0_12px_32px_rgba(99,102,241,0.14)] !px-4 !py-3",
              duration: 3500,
            }}
          />
          {children}
        </VoiceSettingsProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default Providers;

