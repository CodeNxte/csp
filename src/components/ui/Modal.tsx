"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-lg",
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#11183F]/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={cn(
          "relative w-full rounded-[24px] border border-white/95 bg-white/95 p-6 shadow-[0_24px_64px_rgba(17,24,63,0.22)] backdrop-blur-xl",
          maxWidthClass,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E6EAF8] bg-white text-[#5B6488] transition hover:bg-[#F3F6FF] hover:text-[#11183F]"
        >
          <X className="h-4 w-4" />
        </button>

        {title && (
          <div className="mb-4 pr-8">
            <h3 className="text-lg font-extrabold tracking-tight text-[#11183F]">{title}</h3>
            {subtitle && <p className="mt-1 text-xs font-medium text-[#5B6488]">{subtitle}</p>}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
