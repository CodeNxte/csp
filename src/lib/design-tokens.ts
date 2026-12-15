/**
 * CareerSphereAI Centralized Design Tokens
 * Single source of truth mirroring CSS variables in `src/app/globals.css`
 * and Tailwind tokens in `tailwind.config.ts`.
 */

export const BRAND_COLORS = {
  primaryBlue: "#2563EB",
  electricBlue: "#3B82F6",
  deepBlue: "#1D4ED8",
  secondaryViolet: "#6D28D9",
  standardPurple: "#8B5CF6",
  lightPurple: "#C4B5FD",
  magenta: "#D946EF",
} as const;

export const GRADIENTS = {
  primary: "linear-gradient(105deg, #2563EB 0%, #6D28D9 55%, #D946EF 100%)",
  bluePurple: "linear-gradient(105deg, #3B82F6 0%, #6366F1 55%, #8B5CF6 100%)",
  secondary: "linear-gradient(105deg, #2563EB 0%, #8B5CF6 100%)",
  ai: "linear-gradient(105deg, #8B5CF6 0%, #D946EF 100%)",
  heroSoft: "linear-gradient(135deg, #EFF6FF 0%, #F5F7FF 45%, #F3EFFF 100%)",
} as const;

export const BACKGROUNDS = {
  main: "#F5F7FF",
  secondary: "#EEF2FF",
  softLavender: "#F3EFFF",
  icyBlue: "#EFF6FF",
} as const;

export const SURFACES = {
  primary: "#FFFFFF",
  frosted: "bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-[0_8px_30px_rgba(99,102,241,0.06)]",
  frostedSoft:
    "bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/90 backdrop-blur-md border border-indigo-100/80",
  spotlight:
    "bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-[0_10px_28px_rgba(109,40,217,0.24)]",
  secondary: "#FAFBFF",
  ai: "#F5F0FF",
  highlight: "#EEF4FF",
} as const;

export const TEXT_COLORS = {
  heading: "#11183F",
  primary: "#1E293B",
  secondary: "#64748B",
  muted: "#94A3B8",
} as const;

export const BORDERS = {
  standard: "#E2E8F0",
  blue: "#C7D9FF",
  purple: "#DDD0FF",
} as const;

export const FUNCTIONAL_COLORS = {
  success: "#16A34A",
  warning: "#F59E0B",
  error: "#DC2626",
  info: "#2563EB",
} as const;

export const SPACING_SCALE = {
  1: "4px",
  2: "8px",
  3: "12px",
  4: "16px",
  6: "24px",
  8: "32px",
  12: "48px",
  16: "64px",
} as const;

export const RADII = {
  sm: "8px",
  input: "10px",
  button: "12px",
  smallCard: "14px",
  card: "16px",
  largePanel: "20px",
  heroPanel: "22px",
  pill: "999px",
} as const;

export const SHADOWS = {
  card: "0 2px 12px rgba(30, 64, 175, 0.05)",
  hover: "0 8px 24px rgba(37, 99, 235, 0.10)",
  focus: "0 0 0 3px rgba(37, 99, 235, 0.20)",
} as const;

export const CONTAINER_WIDTHS = {
  reading: "768px",
  content: "1200px",
  wide: "1360px",
} as const;

export const TRANSITIONS = {
  standard: "180ms cubic-bezier(0.22, 1, 0.36, 1)",
  medium: "220ms cubic-bezier(0.22, 1, 0.36, 1)",
  slow: "300ms cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

export const Z_INDEX = {
  base: 0,
  sticky: 30,
  navbar: 40,
  sidebar: 45,
  dropdown: 50,
  modal: 60,
  toast: 70,
  commandPalette: 80,
} as const;
