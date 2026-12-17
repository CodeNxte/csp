"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111B55]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "w-full rounded-[20px] border border-[#E1E5F5] bg-white p-6 shadow-soft-lg max-h-[90vh] overflow-y-auto",
          maxWidth,
        )}
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              {title && <h3 className="text-lg font-bold text-[#111B55]">{title}</h3>}
              {subtitle && <p className="text-xs sm:text-sm text-[#68739B] mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="h-8 w-8 rounded-full border border-[#E1E5F5] text-[#68739B] hover:text-[#111B55] hover:bg-[#F5F6FF] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
