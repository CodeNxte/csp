"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { VoiceSettingsProvider } from "@/lib/gemini-live/VoiceSettingsContext";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <VoiceSettingsProvider>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: "#FFFFFF",
              color: "#111B55",
              border: "1px solid #E1E5F5",
              borderRadius: "14px",
              boxShadow: "0 10px 28px rgba(17, 27, 85, 0.10)",
              fontSize: "13px",
              fontWeight: 600,
              padding: "10px 14px",
            },
          }}
        />
      </VoiceSettingsProvider>
    </QueryClientProvider>
  );
}
