import type { ReactNode } from "react";
import type { Metadata } from "next";
import SharedNavbar from "@/features/marketing/components/SharedNavbar";
import SharedFooter from "@/features/marketing/components/SharedFooter";
import { CanvasBackdrop } from "@/features/marketing/components/CanvasBackdrop";
import { BENTO_CANVAS_BASE } from "@/features/marketing/data/site";

/**
 * Public marketing route group. Pages render over the fixed Cobalt/Amethyst
 * Bento Canvas (smooth gradient + Cobalt/Amethyst washes, zero dot pattern) with zero wasted side gutters.
 */
export const metadata: Metadata = {
  robots: "index, follow",
};

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`relative isolate min-h-dvh overflow-x-hidden ${BENTO_CANVAS_BASE} text-[#0F172A]`}>
      <CanvasBackdrop />
      <SharedNavbar />
      <main id="main-content" className="relative w-full">{children}</main>
      <SharedFooter />
    </div>
  );
}
