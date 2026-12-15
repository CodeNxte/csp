import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export const GLOBAL_LOADER_QUOTE =
  "“CareerSphereAI won’t chooses someone or something better. We creates someone or something better.”";

export type LoaderVariant = "page" | "section" | "inline";

export interface GlobalLoaderProps {
  variant?: LoaderVariant;
  label?: string;
  showQuote?: boolean;
  className?: string;
}

/**
 * Centralized loading component for the entire application.
 *
 * Variants:
 * - "page"    - full content-area takeover (route changes, page-level fetches).
 * - "section" - inside cards/panels (component-level fetches).
 * - "inline"  - tiny spinner for buttons/inline actions.
 */
export function GlobalLoader({
  variant = "section",
  label = "Loading…",
  showQuote,
  className,
}: GlobalLoaderProps) {
  if (variant === "inline") {
    return (
      <Loader2 className={cn("h-4 w-4 animate-spin text-accent", className)} role="status" aria-label={label} />
    );
  }

  const isPage = variant === "page";
  const quote = Boolean(showQuote);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        isPage ? "py-12 px-4" : "px-4 py-8",
        className,
      )}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="relative" aria-hidden>
        <div className={cn("rounded-full border-2 border-[#E2E8F0]", isPage ? "h-10 w-10" : "h-8 w-8")} />
        <Loader2
          strokeWidth={2.5}
          className={cn("absolute inset-0 m-auto animate-spin text-[#2563EB]", isPage ? "h-10 w-10" : "h-8 w-8")}
        />
      </div>
      <p className={cn("font-semibold text-[#1E293B]", isPage ? "mt-3 text-sm" : "mt-2 text-xs text-[#64748B]")}>{label}</p>
      {quote && (
        <blockquote className="mt-3 max-w-md">
          <p className="text-xs italic leading-relaxed text-[#64748B]">{GLOBAL_LOADER_QUOTE}</p>
          <cite className="mt-2 block text-[10px] font-bold uppercase tracking-[0.14em] text-[#6D28D9] not-italic">
            CareerSphereAI
          </cite>
        </blockquote>
      )}
    </div>
  );
}

export default GlobalLoader;
