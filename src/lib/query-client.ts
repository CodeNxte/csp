"use client";

import { QueryCache, QueryClient } from "@tanstack/react-query";

/**
 * Shared TanStack Query client.
 *
 * Defaults are preserved from the original React app so cache behaviour (and
 * therefore perceived performance) is unchanged after the rebuild.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 10,
      gcTime: 1000 * 60 * 30,
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      networkMode: "online",
      placeholderData: (previousData: unknown) => previousData,
    },
    mutations: {
      retry: 1,
    },
  },
  queryCache: new QueryCache({
    onError: () => {
      // Cache-level errors are surfaced by DataState; never rethrow here.
    },
  }),
});

/** Drop all cached API data so the next user never sees the previous one. */
export function clearCachedQueries(): void {
  try {
    queryClient.clear();
  } catch {
    /* noop */
  }
}

export default queryClient;
