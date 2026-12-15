"use client";

import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

export interface BrandLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  href?: string;
  showText?: boolean;
  className?: string;
  imageClassName?: string;
  textClassName?: string;
  priority?: boolean;
  ariaLabel?: string;
}

const SIZE_MAP = {
  sm: { image: 28, imgClass: "h-7 w-7 rounded-[8px]", text: "text-sm" },
  md: { image: 36, imgClass: "h-9 w-9 rounded-[10px]", text: "text-base" },
  lg: { image: 40, imgClass: "h-10 w-10 rounded-[12px]", text: "text-lg" },
  xl: { image: 48, imgClass: "h-12 w-12 rounded-[14px]", text: "text-xl" },
};

/**
 * Standardized CareerSphereAI Logo & Wordmark.
 * Preserves `/Logo.png` asset and its blue-purple-magenta brand identity:
 * - "Career" in #11183F (Heading Navy)
 * - "Sphere" in #2563EB (Primary Blue)
 * - "AI" in #6D28D9 -> #D946EF gradient (AI Violet-Magenta)
 */
export function BrandLogo({
  size = "md",
  href,
  showText = true,
  className,
  imageClassName,
  textClassName,
  priority = false,
  ariaLabel = "CareerSphereAI home",
}: BrandLogoProps) {
  const currentSize = SIZE_MAP[size];

  const content = (
    <>
      <Image
        src="/Logo.png"
        alt="CareerSphereAI Logo"
        width={currentSize.image}
        height={currentSize.image}
        className={cn("shrink-0 object-contain transition-transform duration-200", currentSize.imgClass, imageClassName)}
        priority={priority}
      />
      {showText && (
        <span
          className={cn(
            "font-extrabold tracking-tight text-[#11183F] select-none leading-none",
            currentSize.text,
            textClassName,
          )}
        >
          Career<span className="text-[#2563EB]">Sphere</span>
          <span className="bg-[linear-gradient(105deg,#8B5CF6_0%,#D946EF_100%)] bg-clip-text text-transparent">AI</span>
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        prefetch
        className={cn("inline-flex items-center gap-2.5 transition-opacity hover:opacity-95", className)}
        aria-label={ariaLabel}
      >
        {content}
      </Link>
    );
  }

  return <div className={cn("inline-flex items-center gap-2.5", className)}>{content}</div>;
}

export default BrandLogo;
