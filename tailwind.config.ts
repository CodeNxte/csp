import type { Config } from "tailwindcss";

/**
 * CareerSphereAI Unified Design Token System
 * Light education SaaS theme:
 * - Primary Blue #2563EB | Deep Blue #1D4ED8
 * - Secondary Violet #6D28D9 | Standard Purple #8B5CF6 | Light Purple #C4B5FD | Magenta #D946EF
 * - Main Background #F5F7FF | Secondary #EEF2FF | Soft Lavender #F3EFFF | Icy Blue #EFF6FF
 * - Surfaces: #FFFFFF | #FAFBFF | AI #F5F0FF | Highlight #EEF4FF
 * - Typography: Heading #11183F | Body #1E293B | Secondary #64748B | Muted #94A3B8
 * - Font Family: Preserved Playpen Sans (--font-playpen-sans)
 */
const config: Config = {
  content: [
    "./src/app/**/{page,layout,loading,error,global-error,not-found}.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "./src/features/**/*.{js,ts,jsx,tsx}",
    "./src/hooks/**/*.{js,ts,jsx,tsx}",
    "./src/services/**/*.{js,ts,jsx,tsx}",
    "./src/stores/**/*.{js,ts,jsx,tsx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bgPage: "#F5F7FF",
        bgCanvas: "#F5F7FF",
        bgSecondary: "#EEF2FF",
        bgLavender: "#F3EFFF",
        bgIcyBlue: "#EFF6FF",
        bgSurface: "#FFFFFF",
        bgSurfaceHi: "#FAFBFF",
        bgHighlight: "#EEF4FF",
        surface: "#FFFFFF",
        card: "#FFFFFF",
        cardHi: "#FAFBFF",
        border: "#E2E8F0",
        "border-subtle": "#EEF2FF",
        "border-blue": "#C7D9FF",
        "border-purple": "#DDD0FF",
        "border-strong": "#C7D9FF",
        heading: "#11183F",
        text: "#1E293B",
        "text-secondary": "#64748B",
        muted: "#64748B",
        "muted-dim": "#94A3B8",
        inverse: "#FFFFFF",
        primary: "#2563EB",
        accent: "#2563EB",
        accent2: "#6D28D9",
        accentHi: "#2563EB",
        accentSub: "#1D4ED8",
        violet: "#6D28D9",
        purple: "#8B5CF6",
        "purple-light": "#C4B5FD",
        magenta: "#D946EF",
        ai: {
          light: "#F5F0FF",
          lavender: "#F3EFFF",
          soft: "#DDD0FF",
          DEFAULT: "#8B5CF6",
          deep: "#6D28D9",
          magenta: "#D946EF",
        },
        success: "#16A34A",
        successHi: "#22C55E",
        successSub: "#15803D",
        successBg: "rgba(22, 163, 74, 0.08)",
        successBorder: "rgba(22, 163, 74, 0.22)",
        warning: "#F59E0B",
        warningHi: "#FBBF24",
        warningSub: "#D97706",
        warningBg: "rgba(245, 158, 11, 0.10)",
        warningBorder: "rgba(245, 158, 11, 0.25)",
        danger: "#DC2626",
        error: "#DC2626",
        dangerHi: "#EF4444",
        dangerSub: "#B91C1C",
        dangerBg: "rgba(220, 38, 38, 0.08)",
        dangerBorder: "rgba(220, 38, 38, 0.22)",
        info: "#2563EB",
        infoHi: "#3B82F6",
        infoSub: "#1D4ED8",
        infoBg: "rgba(37, 99, 235, 0.08)",
        infoBorder: "#C7D9FF",
        xp: "#8B5CF6",
        streak: "#F59E0B",
        rank: "#D946EF",
        chart1: "#2563EB",
        chart2: "#6D28D9",
        chart3: "#D946EF",
        chart4: "#16A34A",
        chart5: "#8B5CF6",
        chart6: "#64748B",
      },
      fontFamily: {
        sans: ["var(--font-playpen-sans)", "'Playpen Sans'", "sans-serif"],
        display: ["var(--font-playpen-sans)", "'Playpen Sans'", "sans-serif"],
        mono: ["var(--font-playpen-sans)", "'Playpen Sans'", "sans-serif"],
        hand: ["var(--font-playpen-sans)", "'Playpen Sans'", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "10px",
        sm: "8px",
        md: "10px",
        lg: "12px",
        "card-sm": "14px",
        xl: "16px",
        "2xl": "20px",
        hero: "22px",
        "3xl": "24px",
        pill: "999px",
      },
      boxShadow: {
        card: "0 2px 12px rgba(30, 64, 175, 0.05)",
        "card-hover": "0 8px 24px rgba(37, 99, 235, 0.10)",
        elevated: "0 8px 24px rgba(37, 99, 235, 0.10)",
        focus: "0 0 0 3px rgba(37, 99, 235, 0.20)",
        "glow-accent": "0 8px 24px rgba(37, 99, 235, 0.16)",
        "glow-accent-lg": "0 12px 32px rgba(37, 99, 235, 0.22)",
        "glow-ai": "0 8px 24px rgba(139, 92, 246, 0.16)",
        "glow-success": "0 8px 24px rgba(22, 163, 74, 0.16)",
        "glow-warning": "0 8px 24px rgba(245, 158, 11, 0.16)",
        "glow-danger": "0 8px 24px rgba(220, 38, 38, 0.16)",
      },
      backgroundImage: {
        "grad-primary": "linear-gradient(105deg, #2563EB 0%, #6D28D9 55%, #D946EF 100%)",
        "grad-blue-purple": "linear-gradient(105deg, #3B82F6 0%, #6366F1 55%, #8B5CF6 100%)",
        "grad-secondary": "linear-gradient(105deg, #2563EB 0%, #8B5CF6 100%)",
        "grad-ai": "linear-gradient(105deg, #8B5CF6 0%, #D946EF 100%)",
        "grad-brand": "linear-gradient(105deg, #2563EB 0%, #6D28D9 55%, #D946EF 100%)",
        "grad-brand-subtle":
          "linear-gradient(135deg, rgba(239, 246, 255, 0.9) 0%, rgba(243, 239, 255, 0.9) 100%)",
      },
      transitionTimingFunction: {
        "ease-out-cubic": "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-slow": "float 9s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
        "spin-slow": "spin 6s linear infinite",
        "pulse-slow": "pulse 4s ease-in-out infinite",
        "gradient-x": "gradientX 5s linear infinite",
        glow: "glowPulse 3s ease-in-out infinite",
        aurora: "aurora 18s ease-in-out infinite",
        "toast-in": "toastIn 0.25s ease-out",
        "fade-in": "fadeIn 0.25s ease-out",
        "slide-up": "slideUp 0.25s cubic-bezier(0.22, 1, 0.36, 1)",
        "scale-in": "scaleIn 0.2s cubic-bezier(0.22, 1, 0.36, 1)",
        marquee: "marquee 28s linear infinite",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        gradientX: {
          "0%": { backgroundPosition: "0% 50%" },
          "100%": { backgroundPosition: "200% 50%" },
        },
        glowPulse: {
          "0%, 100%": {
            boxShadow: "0 2px 12px rgba(30, 64, 175, 0.06)",
          },
          "50%": {
            boxShadow: "0 8px 24px rgba(37, 99, 235, 0.16)",
          },
        },
        aurora: {
          "0%, 100%": { transform: "translate(0, 0) scale(1)", opacity: "0.7" },
          "33%": { transform: "translate(40px, -30px) scale(1.12)", opacity: "1" },
          "66%": { transform: "translate(-30px, 24px) scale(0.94)", opacity: "0.85" },
        },
        toastIn: {
          from: { opacity: "0", transform: "translateY(-6px) scale(0.97)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        scaleIn: {
          from: { opacity: "0", transform: "scale(0.95)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
