"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ArrowRight, CornerDownLeft } from "lucide-react";
import { cn } from "@/lib/cn";

interface PaletteItem {
  label: string;
  path: string;
  group: string;
}

const NAV_ITEMS: PaletteItem[] = [
  { label: "Dashboard", path: "/dashboard", group: "Start here" },
  { label: "Career Score", path: "/career-score", group: "Start here" },
  { label: "Resume Builder", path: "/resume", group: "Build" },
  { label: "AI Content Studio", path: "/content", group: "Build" },
  { label: "Skill Engine", path: "/skills", group: "Practice" },
  { label: "Aptitude Prep", path: "/aptitude", group: "Practice" },
  { label: "Voice Practice", path: "/voice", group: "Practice" },
  { label: "AI Interview Studio", path: "/studio", group: "Practice" },
  { label: "Achievements", path: "/achievements", group: "Explore" },
  { label: "Refer & Earn", path: "/refer", group: "Explore" },
  { label: "Notifications", path: "/notifications", group: "System" },
  { label: "Billing", path: "/settings?tab=billing", group: "System" },
  { label: "Settings", path: "/settings", group: "System" },
];

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset the palette whenever it opens. Adjusting state during render is React's
  // recommended alternative to an effect here: it avoids the extra commit and the
  // cascading render that a synchronous setState-in-effect produces.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery("");
      setActiveIndex(0);
    }
  }

  // Focusing the input is a real DOM side effect, so it belongs in an effect.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [query]);

  const go = (item: PaletteItem | undefined) => {
    if (!item) return;
    onClose();
    router.push(item.path);
  };

  const grouped = useMemo(() => {
    const map = new Map<string, PaletteItem[]>();
    for (const item of results) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [results]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#11183F]/35 backdrop-blur-xs"
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-xl max-h-[calc(100dvh-4rem)] flex flex-col overflow-hidden rounded-[20px] border border-white/90 bg-white/95 backdrop-blur-md shadow-[0_20px_56px_rgba(99,102,241,0.18)]"
          >
            <div className="flex shrink-0 items-center gap-3 border-b border-indigo-100/70 px-4 py-3.5">
              <Search className="h-5 w-5 shrink-0 text-[#2563EB]" aria-hidden />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveIndex((i) => Math.min(i + 1, results.length - 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIndex((i) => Math.max(i - 1, 0));
                  } else if (e.key === "Enter") {
                    go(results[activeIndex]);
                  } else if (e.key === "Escape") {
                    onClose();
                  }
                }}
                placeholder="Jump to a page or action..."
                aria-label="Search pages"
                className="flex-1 bg-transparent text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none"
              />
              <span className="rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-[#4F46E5]">
                ESC
              </span>
            </div>

            <div className="scrollbar-thin max-h-[320px] flex-1 min-h-0 overflow-y-auto p-2 overscroll-contain">
              {results.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-[#64748B]">No results for “{query}”</p>
              )}
              {grouped.map(([group, items]) => (
                <div key={group} className="mb-2 last:mb-0">
                  <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                    {group}
                  </p>
                  {items.map((item) => {
                    const idx = results.indexOf(item);
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => go(item)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors cursor-pointer",
                          active ? "bg-indigo-50 text-[#2563EB]" : "text-[#1E293B] hover:bg-indigo-50/40",
                        )}
                      >
                        <span className="font-semibold">{item.label}</span>
                        {active && <CornerDownLeft className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 border-t border-indigo-100/70 bg-indigo-50/40 px-4 py-2.5 text-[11px] text-[#64748B]">
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[10px] font-bold">↑↓</kbd> Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[10px] font-bold">↵</kbd> Open
              </span>
              <span className="ml-auto flex items-center gap-1 font-semibold text-[#2563EB]">
                <ArrowRight className="h-3 w-3" aria-hidden /> CareerSphereAI
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default CommandPalette;
