"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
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
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <VoiceSettingsProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                background: "rgba(255, 255, 255, 0.96)",
                color: "#111B55",
                border: "1px solid #E1E5F5",
                borderRadius: "16px",
                boxShadow: "0 12px 32px rgba(67, 97, 238, 0.14)",
                fontFamily: 'var(--font-playpen-sans), "Playpen Sans", sans-serif',
                fontSize: "13px",
                fontWeight: 600,
                padding: "10px 14px",
              },
            }}
          />
        </VoiceSettingsProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
