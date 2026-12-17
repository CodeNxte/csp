import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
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
        sans: ["var(--font-sans)", "Plus Jakarta Sans", "DM Sans", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-display)", "Plus Jakarta Sans", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        card: "18px",
        "card-sm": "14px",
        "card-lg": "20px",
      },
      boxShadow: {
        card: "0 4px 20px rgba(17, 27, 85, 0.04)",
        "card-hover": "0 12px 32px rgba(67, 97, 238, 0.10)",
        soft: "0 2px 10px rgba(17, 27, 85, 0.03)",
        cta: "0 8px 24px rgba(113, 56, 232, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
