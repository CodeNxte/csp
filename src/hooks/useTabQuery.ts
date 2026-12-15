"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export interface UseTabQueryOptions<T extends string> {
  paramName?: string;
  defaultTab: T;
  validTabs: readonly T[];
  aliasMap?: Record<string, T>;
  storageKey?: string;
}

/**
 * Universal Next.js URL Query-Param synchronized tab state hook.
 * Derives active tab state reactively from ?[paramName]=... in the URL,
 * supports aliases (e.g. ?tab=gap-analysis -> gaps), graceful fallback,
 * and optional sessionStorage persistence.
 */
export function useTabQuery<T extends string>({
  paramName = "tab",
  defaultTab,
  validTabs,
  aliasMap,
  storageKey,
}: UseTabQueryOptions<T>): [T, (tab: T) => void] {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const resolveTab = useCallback(
    (raw: string | null | undefined): T | null => {
      if (!raw) return null;
      const lower = raw.trim().toLowerCase();
      if (aliasMap && aliasMap[lower]) {
        return aliasMap[lower];
      }
      const match = validTabs.find((t) => t.toLowerCase() === lower);
      return match ?? null;
    },
    [aliasMap, validTabs]
  );

  const activeTab: T = useMemo(() => {
    const fromUrl = resolveTab(searchParams.get(paramName));
    if (fromUrl) return fromUrl;

    if (storageKey && typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem(storageKey);
        const fromStorage = resolveTab(saved);
        if (fromStorage) return fromStorage;
      } catch {
        /* ignore */
      }
    }
    return defaultTab;
  }, [defaultTab, paramName, resolveTab, searchParams, storageKey]);

  const setTab = useCallback(
    (nextTab: T) => {
      if (storageKey && typeof window !== "undefined") {
        try {
          sessionStorage.setItem(storageKey, nextTab);
        } catch {
          /* ignore */
        }
      }

      const params = new URLSearchParams(searchParams.toString());
      params.set(paramName, nextTab);

      const query = params.toString();
      const nextUrl = query ? `${pathname}?${query}` : pathname;
      router.replace(nextUrl, { scroll: false });
    },
    [paramName, pathname, router, searchParams, storageKey]
  );

  return [activeTab, setTab];
}

export default useTabQuery;
