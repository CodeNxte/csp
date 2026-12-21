"use client";
import { cn } from '@/lib/cn';

/** Which decorative treatment to render. */
export type BackgroundVariant = 'orbs' | 'aurora';

export interface BackgroundFXProps {
  variant?: BackgroundVariant;
  className?: string;
}

/**
 * Decorative background: soft brand washes + grid. Position absolutely inside a relative parent.
 * Static (no floating animation) - motion is reserved for feedback, not decoration.
 */
export function BackgroundFX({ variant = 'orbs', className }: BackgroundFXProps) {
  return (
    <div className={cn('pointer-events-none select-none absolute inset-0 z-0 overflow-hidden', className)} aria-hidden>
      {variant === 'orbs' && (
        <>
          <div
            className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-accent/[0.035] blur-[110px]"
            style={{
              maskImage: 'radial-gradient(circle, black 12%, transparent 72%)',
              WebkitMaskImage: 'radial-gradient(circle, black 12%, transparent 72%)',
            }}
          />
          <div
            className="absolute -right-24 top-1/3 h-[340px] w-[340px] rounded-full bg-accent2/[0.03] blur-[110px]"
            style={{
              maskImage: 'radial-gradient(circle, black 12%, transparent 72%)',
              WebkitMaskImage: 'radial-gradient(circle, black 12%, transparent 72%)',
            }}
          />
        </>
      )}
      {variant === 'aurora' && (
        <div className="absolute inset-0 bg-gradient-to-br from-accent/[0.04] via-transparent to-accent2/[0.03]" />
      )}
      <div
        className="absolute inset-0 bg-grid opacity-55"
        style={{
          maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 74%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, transparent 74%)',
        }}
      />
    </div>
  );
}