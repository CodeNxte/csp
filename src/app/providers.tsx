"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";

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
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3200,
          style: {
            background: "rgba(255, 255, 255, 0.96)",
            color: "#11183F",
            border: "1px solid #E4D9FF",
            borderRadius: "16px",
            boxShadow: "0 12px 30px rgba(99, 102, 241, 0.14)",
            fontSize: "13px",
            fontWeight: 600,
            padding: "10px 14px",
          },
          success: {
            iconTheme: { primary: "#10B981", secondary: "#FFFFFF" },
          },
          error: {
            iconTheme: { primary: "#E11D48", secondary: "#FFFFFF" },
          },
        }}
      />
    </QueryClientProvider>
  );
}
