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
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      {variant === 'orbs' && (
        <>
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-accent/[0.06] blur-3xl" />
          <div className="absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-accent2/[0.05] blur-3xl" />
        </>
      )}
      {variant === 'aurora' && (
        <div className="absolute inset-0 bg-gradient-to-br from-accent/[0.07] via-transparent to-accent2/[0.05]" />
      )}
      <div
        className="absolute inset-0 bg-grid"
        style={{
          maskImage: 'radial-gradient(ellipse at center, black 45%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 45%, transparent 78%)',
        }}
      />
    </div>
  );
}