import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "!./src/app/api/**/*",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "var(--font-dm-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        body: ["var(--font-dm-sans)", "var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        ink: {
          DEFAULT: "#11183F",
          secondary: "#4B5578",
          muted: "#6B7599",
          subtle: "#8B95B5",
        },
        brand: {
          blue: "#3B82F6",
          cobalt: "#2563EB",
          indigo: "#4F46E5",
          violet: "#8B5CF6",
          purple: "#A855F7",
          magenta: "#D946EF",
        },
        surface: {
          canvas: "#F2F5FF",
          frosted: "rgba(255, 255, 255, 0.90)",
          lavender: "#F5F0FF",
          sky: "#EFF6FF",
          mint: "#E6F9F0",
          rose: "#FEECEF",
          amber: "#FFF7E6",
        },
      },
      borderRadius: {
        card: "20px",
        hero: "22px",
      },
      boxShadow: {
        card: "0 8px 30px rgba(99, 102, 241, 0.07)",
        "card-hover": "0 14px 36px rgba(99, 102, 241, 0.12)",
        "cta-glow": "0 8px 22px rgba(109, 74, 255, 0.28)",
        "pill-soft": "0 4px 16px rgba(99, 102, 241, 0.08)",
        sidebar: "4px 0 28px rgba(99, 102, 241, 0.06)",
      },
      backgroundImage: {
        "cs-primary": "linear-gradient(90deg, #3B82F6 0%, #6366F1 48%, #A855F7 84%, #D946EF 100%)",
        "cs-primary-hover": "linear-gradient(90deg, #2563EB 0%, #4F46E5 48%, #9333EA 84%, #C026D3 100%)",
        "cs-hero": "linear-gradient(135deg, rgba(239,245,255,0.96) 0%, rgba(244,239,255,0.94) 55%, rgba(249,236,255,0.92) 100%)",
        "cs-spotlight": "linear-gradient(135deg, #2F7CF6 0%, #6D5DFB 52%, #B84CF6 100%)",
        "cs-nav-active": "linear-gradient(90deg, #EDF3FF 0%, #F3EBFF 58%, #FCEEFF 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
