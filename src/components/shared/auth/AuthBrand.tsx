"use client";

import { BrandLogo } from "@/components/ui/BrandLogo";
import { cn } from "@/lib/cn";

export interface AuthBrandProps {
  centered?: boolean;
  homeLink?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
}

/**
 * Standardized AuthBrand header component for auth screens,
 * powered by the unified BrandLogo component with Editorial Luxury multi-tone typography.
 */
export function AuthBrand({ centered = false, homeLink = false, size = "lg" }: AuthBrandProps) {
  return (
    <div className={cn(centered ? "mb-8 flex items-center justify-center" : "flex items-center")}>
      <BrandLogo
        size={size}
        href={homeLink ? "/" : undefined}
        ariaLabel="CareerSphereAI home"
      />
    </div>
  );
}

export default AuthBrand;
