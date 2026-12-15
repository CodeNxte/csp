"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Everything `setParams` accepts as its "next query string". */
export type NextQuery = string | URLSearchParams | Record<string, string> | null | undefined;

export interface SetParamsOptions {
  /** Defaults to true; pass `{ replace: false }` to push a history entry. */
  replace?: boolean;
}

export type SetParams = (next: NextQuery, opts?: SetParamsOptions) => void;

/**
 * Native query-param state for the App Router.
 *
 * Returns a `[params, setParams]` tuple: `params` is the current
 * `URLSearchParams`, and `setParams(next, { replace })` navigates to the same
 * pathname with the new query string (`replace` defaults to true, pass
 * `{ replace: false }` to push). Implemented purely on `next/navigation`.
 */
export function useQueryParams(): [URLSearchParams, SetParams] {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const params = useMemo(
    () => new URLSearchParams(searchParams.toString()),
    [searchParams],
  );

  const setParams = useCallback<SetParams>(
    (next, opts) => {
      let qs = "";
      if (typeof next === "string") {
        qs = next.replace(/^\?/, "");
      } else if (next instanceof URLSearchParams) {
        qs = next.toString();
      } else {
        qs = new URLSearchParams(next ?? {}).toString();
      }
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (opts?.replace === false) router.push(url);
      else router.replace(url);
    },
    [pathname, router],
  );

  return [params, setParams];
}

export default useQueryParams;
