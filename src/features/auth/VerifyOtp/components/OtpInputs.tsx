"use client";
import { useRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';

const LENGTH = 6;

export interface OtpInputsProps {
  /** The code so far; one character per box. */
  value: string;
  onChange: (value: string) => void;
  /** Fired once every box is filled. */
  onComplete?: (code: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  /** Bumping this replays the shake animation. */
  errorKey?: string | number;
}

/**
 * Six-box OTP input.
 * - Auto-advances on entry, backspace/arrow navigation
 * - Pastes a full code across boxes (incl. SMS autofill via one-time-code)
 * - Calls onComplete(fullCode) once all boxes are filled
 */
export default function OtpInputs({ value, onChange, onComplete, disabled, hasError, errorKey }: OtpInputsProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  const digits: string[] = Array.from({ length: LENGTH }, (_, i) => value[i] || '');

  const focusBox = (i: number): void => {
    const el = refs.current[Math.max(0, Math.min(LENGTH - 1, i))];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const commit = (next: string[]): void => {
    const code = next.join('');
    onChange(code);
    if (code.length === LENGTH && next.every((d) => d !== '') && onComplete) {
      // Let the last digit paint before submitting
      setTimeout(() => onComplete(code), 150);
    }
  };

  const handleChange = (i: number, e: React.ChangeEvent<HTMLInputElement>): void => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) return;
    const next = [...digits];
    // Autofill/paste can land multiple chars in one box - spread them forward
    const chars = raw.slice(0, LENGTH - i).split('');
    chars.forEach((c, k) => {
      next[i + k] = c;
    });
    commit(next);
    focusBox(i + chars.length);
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[i]) {
        next[i] = '';
        commit(next);
      } else if (i > 0) {
        next[i - 1] = '';
        commit(next);
        focusBox(i - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusBox(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusBox(i + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>): void => {
    e.preventDefault();
    const text = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, LENGTH);
    if (!text) return;
    const next = Array.from({ length: LENGTH }, (_, i) => text[i] || '');
    commit(next);
    focusBox(Math.min(text.length, LENGTH - 1));
  };

  return (
    <motion.div
      key={errorKey}
      animate={errorKey ? { x: [0, -9, 9, -6, 6, 0] } : { x: 0 }}
      transition={{ duration: 0.4 }}
      className="flex items-center justify-center gap-1.5 sm:gap-2"
      role="group"
      aria-label="6-digit verification code"
    >
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          autoFocus={i === 0}
          aria-label={`Digit ${i + 1}`}
          value={d}
          disabled={disabled}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          maxLength={1}
          className={cn(
            'h-11 w-10 rounded-[10px] border text-center font-mono text-lg font-bold tabular-nums transition-all duration-150 sm:h-12 sm:w-11 sm:text-xl',
            'bg-white text-[#11183F] outline-none placeholder:text-[#94A3B8] shadow-card',
            'focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-[#2563EB]/20',
            'disabled:cursor-not-allowed disabled:opacity-50',
            hasError
              ? 'border-[#DC2626] bg-[#DC2626]/5 text-[#DC2626]'
              : d
                ? 'border-[#2563EB] bg-[#EFF6FF] text-[#11183F]'
                : 'border-[#E2E8F0] hover:border-[#C7D9FF]'
          )}
        />
      ))}
    </motion.div>
  );
}
