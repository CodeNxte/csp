import { BENTO_CANVAS_CLASS } from "@/features/marketing/data/site";

/**
 * Viewport-fixed light canvas behind every public page: the Ice-Blue-to-Pearl
 * gradient with Cobalt and Amethyst washes (smooth gradient, zero dot pattern).
 *
 * Render as the first child of a `relative isolate` shell. The negative
 * z-index keeps it above the shell background and below all page content.
 */
export function CanvasBackdrop() {
  return (
    <>
      <div aria-hidden className={`pointer-events-none fixed inset-0 -z-20 ${BENTO_CANVAS_CLASS}`} />
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[#F5F7FF]/18" />
    </>
  );
}

export default CanvasBackdrop;
