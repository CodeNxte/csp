"use client";

import { useEffect } from "react";

/**
 * UX deterrent only - NOT a security control.
 *
 * Call once at the root application level to discourage casual right-clicking
 * and DevTools shortcuts. Every blocked action is trivial to bypass (another
 * browser, disabled JS, devtools protocol, OS-level tools), so never rely on
 * this to protect secrets or authorization. Real protection lives server-side.
 *
 * Blocks:
 *   - Right-click context menu (contextmenu)
 *   - F12
 *   - Ctrl+U / Cmd+U (View Source)
 *   - Ctrl+Shift+I / Cmd+Option+I (DevTools Inspector)
 *   - Ctrl+Shift+J / Cmd+Option+J (Console)
 *   - Ctrl+Shift+C / Cmd+Option+C (Elements)
 */
export function useSecurityLock(enabled: boolean = true): void {
  useEffect(() => {
    if (!enabled) return;

    const handleContextMenu = (e: Event) => {
      e.preventDefault();
    };

    const handleKeydown = (e: KeyboardEvent) => {
      // Block F12
      if (e.key === "F12") {
        e.preventDefault();
      }
      // Block Ctrl+U / Cmd+U (View Source)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "u") {
        e.preventDefault();
      }
      // Block Ctrl+Shift+I/J/C / Cmd+Option+I/J/C (DevTools)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
        const key = e.key.toLowerCase();
        if (["i", "j", "c"].includes(key)) {
          e.preventDefault();
        }
      }
    };

    document.addEventListener("contextmenu", handleContextMenu, true);
    document.addEventListener("keydown", handleKeydown, true);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu, true);
      document.removeEventListener("keydown", handleKeydown, true);
    };
  }, [enabled]);
}
