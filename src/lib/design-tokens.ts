export const COLORS = {
  primaryBlue: "#3185F6",
  secondaryBlue: "#4361EE",
  primaryPurple: "#7138E8",
  secondaryPurple: "#9B4DFF",
  accentPink: "#D94FEA",
  lightBlue: "#EAF3FF",
  lightLavender: "#F0EBFF",
  softPink: "#FBEAFF",
  canvas: "#F5F6FF",
  card: "#FFFFFF",
  textPrimary: "#111B55",
  textSecondary: "#68739B",
  border: "#E1E5F5",
  success: "#16B981",
  warning: "#F59E0B",
  error: "#EF476F",
} as const;

export const SURFACE_CLASSES = {
  card: "rounded-[18px] border border-[#E1E5F5] bg-[#FFFFFF] shadow-[0_4px_20px_rgba(17,27,85,0.04)]",
  cardInteractive:
    "rounded-[18px] border border-[#E1E5F5] bg-[#FFFFFF] shadow-[0_4px_20px_rgba(17,27,85,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C7D4FA] hover:shadow-[0_12px_30px_rgba(67,97,238,0.10)]",
  tintBlue: "rounded-[18px] border border-[#D4E4FF] bg-[#EAF3FF]",
  tintLavender: "rounded-[18px] border border-[#E2D6FF] bg-[#F0EBFF]",
  tintPink: "rounded-[18px] border border-[#F5D0FB] bg-[#FBEAFF]",
  heroGradient:
    "rounded-[20px] border border-[#D9E2FF] bg-gradient-to-br from-[#EAF3FF] via-[#F0EBFF] to-[#FBEAFF]",
  spotlightGradient:
    "rounded-[20px] bg-gradient-to-br from-[#3185F6] via-[#7138E8] to-[#D94FEA] text-white shadow-[0_12px_32px_rgba(113,56,232,0.25)]",
} as const;

export const BUTTON_GRADIENT =
  "bg-gradient-to-r from-[#3185F6] via-[#7138E8] to-[#D94FEA] text-white shadow-[0_8px_22px_rgba(113,56,232,0.24)] hover:opacity-95";
