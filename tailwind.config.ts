import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: "#3185F6",
          "blue-secondary": "#4361EE",
          purple: "#7138E8",
          "purple-secondary": "#9B4DFF",
          pink: "#D94FEA",
          "light-blue": "#EAF3FF",
          "light-lavender": "#F0EBFF",
          "soft-pink": "#FBEAFF",
        },
        surface: {
          canvas: "#F5F6FF",
          card: "#FFFFFF",
          border: "#E1E5F5",
        },
        ink: {
          primary: "#111B55",
          secondary: "#68739B",
        },
        semantic: {
          success: "#16B981",
          warning: "#F59E0B",
          error: "#EF476F",
        },
      },
      fontFamily: {
        sans: ["var(--font-playpen-sans)", "Playpen Sans", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-playpen-sans)", "Playpen Sans", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-playpen-sans)", "Playpen Sans", "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: {
        card: "20px",
        "card-sm": "14px",
        "card-lg": "24px",
      },
      backdropBlur: {
        xs: "8px",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(17, 27, 85, 0.04)",
        card: "0 6px 24px rgba(67, 97, 238, 0.06), 0 1px 3px rgba(17, 27, 85, 0.03)",
        "card-hover": "0 14px 36px rgba(113, 56, 232, 0.12), 0 2px 6px rgba(49, 133, 246, 0.06)",
        soft: "0 6px 20px rgba(67, 97, 238, 0.14)",
        "soft-lg": "0 14px 36px rgba(113, 56, 232, 0.18), 0 4px 12px rgba(17, 27, 85, 0.06)",
        cta: "0 10px 26px rgba(113, 56, 232, 0.28)",
        glow: "0 0 0 4px rgba(113, 56, 232, 0.10), 0 12px 32px rgba(49, 133, 246, 0.16)",
      },
      keyframes: {
        floatSlow: {
          "0%, 100%": { transform: "translate3d(0px, 0px, 0px)" },
          "50%": { transform: "translate3d(0px, -6px, 0px)" },
        },
        auroraDrift: {
          "0%, 100%": { transform: "translate3d(0px, 0px, 0px) scale(1)", opacity: "0.7" },
          "50%": { transform: "translate3d(18px, -14px, 0px) scale(1.04)", opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "float-slow": "floatSlow 5s ease-in-out infinite",
        "aurora-drift": "auroraDrift 22s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
