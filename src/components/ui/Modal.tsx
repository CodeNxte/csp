"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { MOTION_EASE } from "@/components/ui/MotionPrimitives";

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  description,
  footer,
  children,
  maxWidth = "max-w-lg",
  size,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: string;
  size?: string;
  className?: string;
}) {
  const SIZE_MAX: Record<string, string> = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    none: "max-w-full",
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111B55]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className={cn(
              "w-full rounded-[20px] border border-[#E1E5F5] bg-white p-6 shadow-soft-lg max-h-[90vh] overflow-y-auto",
              size ? (SIZE_MAX[size] ?? maxWidth) : maxWidth,
              className,
            )}
          >
            {(title || subtitle || description) && (
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="min-w-0">
                  {title && <h3 className="text-lg font-extrabold text-[#111B55] leading-snug">{title}</h3>}
                  {subtitle && <p className="text-xs sm:text-sm text-[#68739B] mt-0.5">{subtitle}</p>}
                  {description && <p className="text-xs sm:text-sm text-[#68739B] mt-0.5">{description}</p>}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="h-8 w-8 rounded-full border border-[#E1E5F5] text-[#68739B] hover:text-[#111B55] hover:bg-[#F5F6FF] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            {children}
            {footer && <div className="mt-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
